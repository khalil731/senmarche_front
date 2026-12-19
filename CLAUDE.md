# CLAUDE.md — Instructions pour coder Sen Marché

Ce fichier se place à la racine du repo. Il donne le contexte à Claude / Claude Code.

## Projet
Sen Marché : PWA e-commerce 100 % sénégalaise (univers Marché alimentaire + univers Beauté), fonctionnalité phare « Je cuisine… » (plat sénégalais → liste d'ingrédients → panier), produits **achetés** à des vendeurs locaux puis revendus par Sen Marché, conseiller teint par photo (teinte révélée après achat), paiement Wave / Orange Money uniquement, fidélité Teranga Points, carte SVG du Sénégal, dashboard admin multi-rôles.
Lire d'abord : `docs/10_DECISIONS_COMMANDITAIRE.md` (décisions du 16 déc. 2026 — **prime sur le reste**), `docs/01_CAHIER_DES_CHARGES.md`, `docs/04_ARCHITECTURE_TECHNIQUE.md`, `docs/05_DESIGN_SYSTEM.md`.

## Stack
Installé et utilisé : Next.js App Router + React 19 + TypeScript strict · Tailwind 4 (composants écrits à la main, **pas** de shadcn/ui) · Motion + animations CSS · Prisma + PostgreSQL · Better Auth (OTP téléphone + OTP e-mail via Brevo) · next-intl (**fr, en** ; le wolof reste en audio) · Zustand · Zod · MapLibre · Vitest.
Prévu mais pas encore installé : GSAP, Lottie, Recharts (toujours pas installé : les KPI du dashboard sont des chiffres, les courbes de la tâche 3.2 restent à faire), Serwist et Web Push (sprint 4), Playwright.
Écarté le 16 déc. 2026 (tâche 0.4) : shadcn/ui et Radix (composants maison), TanStack Query et React Hook Form (retirés du `package.json`). Ne pas les réintroduire sans raison écrite ; un composant Radix isolé reste possible pour le dashboard.

## Comptes et images (17 déc. 2026)
- **On s'inscrit par le téléphone.** Inscription client = numéro + code SMS, rien d'autre ; l'e-mail est **facultatif**. Un compte sans e-mail déclaré porte une adresse technique `…@phone.senmarche.invalid` qui ne s'affiche jamais et ne reçoit rien (`features/auth/email.ts`).
- **Connexion par code e-mail (18 déc. 2026, Brevo)** : un compte qui **porte déjà** une vraie adresse peut aussi se connecter avec un code reçu par e-mail (plugin `emailOTP` de Better Auth, `lib/auth.ts`). **Jamais d'inscription par e-mail** (`disableSignUp: true`) : une adresse inconnue ne reçoit rien, sans le dire. Envoi par l'API transactionnelle Brevo (`lib/mail.ts`, gabarit HTML aux couleurs de Sen Marché `modeleMail()`, code haché en base, 3 essais, 5 min, 3 envois / 10 min). Sans `BREVO_API_KEY` + `SENMARCHE_MAIL_FROM`, l'onglet E-mail n'apparaît pas. Ne jamais journaliser une adresse, un code ou la réponse de Brevo.
- **Les comptes du personnel sont créés par le super administrateur seul** (18 déc. : la permission déléguée `creerCompte` ne suffit plus) depuis `/admin/utilisateurs`, avec leurs droits. **Aucun mot de passe n'est créé ni transmis** : si un e-mail est saisi, une invitation Brevo part (`features/admin/mail-agent.ts`) et la personne se connecte par code e-mail ; sinon par code SMS. `phoneVerified` ne passe à vrai qu'à une connexion par SMS.
- **Le catalogue est saisi par l'admin** (ou un rôle à qui elle donne le droit). Un produit sans fournisseur est public dès qu'il est `PUBLIE` ; `publicProductWhere()` le prévoit.
- **Photos** : envoyées depuis le dashboard **et, depuis le 17 déc. au soir, par le client qui dépose une réclamation** (tâche 3.21), prises à l'appareil ou importées, réduites à 1600 px **dans le navigateur**, servies par `/api/media/<id>`. Le champ est le même des deux côtés (`components/media/ChampsPhotos.tsx`, variante `catalogue` ou `reclamation`). Les octets sont en base (`MediaAsset`) : **décision du 17 déc., § 8 du document 10** — pas de Cloudinary, pas de bucket, et on n'y revient pas sans raison écrite. Pour en changer un jour, ne toucher qu'à `features/media/image.ts`. Une tâche planifiée efface les images orphelines — **tout champ qui porte une image doit figurer dans `referencesUtilisees()`**, sinon ce ménage supprimera des images en service. Jamais de SVG, et le type est relu dans les octets côté serveur, pas cru sur parole.
- **Toutes les images ne sont pas publiques.** `MediaAsset.scope` vaut `PUBLIC` (catalogue : servi à tous, cache d'un an) ou `RECLAMATION` (photo déposée par un client : servie à son auteur et aux rôles qui traitent les réclamations, **404** pour tout le monde d'autre, cache privé). Une adresse que personne ne devine n'est pas une protection : elle passe dans l'historique, dans un copier-coller, dans une capture d'écran. Pour un nouvel usage non public, ajouter une valeur à `MediaScope`, jamais réutiliser `PUBLIC`.
- **Ce qui autorise un envoi n'est pas toujours un rôle.** Le dashboard envoie au titre de `ROLES_CATALOGUE` ; un client réclamant envoie au titre de **sa commande** — livrée, à lui, dans les trente minutes, sans réclamation ouverte. `features/commandes/reclamation-serveur.ts` (`accesReclamation()`) porte cette règle et est lu **à la fois** par `POST /api/media` et par le dépôt de la réclamation : ne jamais recopier ce contrôle ailleurs. Les photos reçues sont revérifiées en base (portée + auteur) avant d'entrer dans `Claim.photos`, qui n'accepte **aucune** adresse extérieure.

## Règles impératives
1. **Argent** : FCFA en `Int`, jamais de `Float`. Formatage via `formatFcfa()` (`1 500 FCFA`).
2. **Paiement** : une commande passe `PAYEE` uniquement après vérification serveur (webhook signé + GET statut). Jamais sur le seul `success_url`. Idempotence par `providerRef`.
3. **Pas de paiement à la livraison.**
4. **Rôles** : `requireRole()` dans chaque Server Action et route API admin/vendeur/livreur. Créé le 17 déc. (tâche 3.1) : `features/auth/roles.ts` porte les règles **pures** (`aLeRole()`, listes de rôles, **sans hiérarchie** : un `ADMIN` ne passe pas un contrôle `['LIVREUR']`), `features/auth/roles-serveur.ts` porte `verifierRole()` (pour une action : renvoie l'acteur) et `requireRole()` (pour une page : redirige ou `notFound()`). Les deux **relisent les rôles et `isBlocked` en base**, jamais depuis la session. Les sections du dashboard et leurs rôles vivent dans `features/admin/navigation.ts`, lue à la fois par la navigation et par la garde de chaque page. **Une seule exception à l'absence de hiérarchie** (17 déc.) : `SUPER_ADMIN` — le compte de la commanditaire — passe tous les contrôles, y compris l'espace livreur. Les données restent filtrées par propriétaire (`courierId`, `customerId`) : passer un contrôle de rôle n'a jamais donné accès aux données de quelqu'un d'autre.
5. **Textes** : aucun texte en dur ; tout dans `src/messages/fr.json` et `en.json`, à parité stricte de clés *et* de variables `{…}` (vérifiée par `tests/messages.test.ts`).
6. **Thème** : couleurs uniquement via les variables CSS de `styles/tokens.css` (`data-universe`, `data-gender`). Beauté = rose seulement si `gender = F`.
7. **Accessibilité** : toute action = icône + texte ; boutons ≥ 48 px ; `SpeakButton` sur noms de produits/plats ; contraste AA.
8. **Animations** : `transform`/`opacity` seulement ; respecter `prefers-reduced-motion` et `saveData`.
9. **Responsive** : tester 360 px, 768 px, 1280 px, 1920 px.
10. **Server Components par défaut** ; `"use client"` seulement si interaction.
11. **Formulaires** : un schéma Zod par formulaire, partagé front/back (le composant refuse ce que l'action refuserait). Les formulaires sont écrits à la main (état React + Server Action), **pas** avec React Hook Form. Toute validation refaite côté serveur, sans exception.
12. **Conseiller teint** : la photo ne quitte jamais le navigateur ; le nom/la référence de la teinte (`FoundationShade.shadeName`, `sku`, `id`) n'est JAMAIS envoyé au client avant le paiement vérifié (ni dans l'API, ni dans le HTML, ni dans les props) ; seul le serveur choisit la teinte.
13. **Fournisseurs — achat ferme** (décisions 5.1, 5.2 et 5.6 du 16 déc. 2026 ; remplace le dépôt-vente du § 4 bis) : Sen Marché **achète** les produits aux vendeurs locaux et les revend pour son compte. Plus de reversement après vente, plus d'auto-inscription de partenaires. Donc :
    - `Product.price` (prix public) n'est écrit que par `GESTIONNAIRE`/`ADMIN` ; `Product.costPrice` est le **prix d'achat**, saisi par l'admin ou l'`AGENT`, jamais par le fournisseur. `OrderItem.unitCostPrice` reste figé à la commande : c'est la marge réelle de la vente.
    - rien n'est public sans double condition : `Product.status = PUBLIE` **et** `Partner.status = VALIDE` — via le helper partagé `publicProductWhere()`, jamais réécrit à la main. Cette règle ne bouge pas : un fournisseur écarté ne vend plus, même sur des fiches déjà publiées.
    - aucune coordonnée de fournisseur exposée au client (`phone`, `payoutPhone`, `contactName`) ; aucune coordonnée de client exposée à un fournisseur. Liste blanche `PARTENAIRE_CHAMPS_PUBLICS`.
    - **gelé jusqu'à décision** : auto-inscription en ligne, file d'instruction, espace `/vendeur`, modération des produits proposés, reversements (`Payout`), notifications aux partenaires. Ne rien écrire là-dessus, ne rien supprimer non plus : voir § 2 de `docs/10_DECISIONS_COMMANDITAIRE.md`.
    - si l'espace `/vendeur` est un jour rouvert : `requireRole(['VENDEUR'])` **plus** filtrage par `partnerId` résolu côté serveur — jamais un `partnerId` venant du client.
14. **Règles de commande actées** (document de cadrage du 16 déc. 2026) — elles priment sur le cahier des charges :
    - **aucun minimum de commande** (`DeliveryZone.minOrder = 0`) ;
    - **bêta à Dakar uniquement** ; les autres régions affichent « Bientôt disponible » (`Region.availability`) ;
    - le client peut **annuler dans les 10 minutes** suivant le paiement ;
    - **aucun remplacement de produit sans son accord explicite** ;
    - **réclamation avec photos dans les 30 minutes** suivant la livraison ;
    - tout remboursement part vers le **moyen de paiement d'origine**, pour le montant payé ;
    - **ne jamais inventer** un délai de remboursement, un barème de fidélité, une garantie ou un engagement de service : ce qui n'est pas tranché ne s'écrit pas dans une page publique (§ 6 du document 10).
15. Commits conventionnels (`feat:`, `fix:`…), une PR par tâche du backlog (`docs/03_SPRINTS.md`).

## Chaîne vérifiée le 17 déc. 2026
Premier passage réel de `pnpm lint && pnpm typecheck && pnpm test` + `pnpm build` : **tout passe** (288 tests, 23 fichiers au 17 déc. au soir). Les douze migrations s'appliquent et `prisma migrate diff` ne voit **aucun écart** avec `schema.prisma`. Sept pièges relevés ce jour-là, à ne pas réintroduire :
- **`src/proxy.ts`, jamais à la racine.** Le proxy next-intl doit être à côté du dossier `app` : comme `app` vit dans `src/`, le fichier aussi. À la racine, Next ne le charge pas du tout et `/` renvoie **404** au lieu de rediriger vers `/fr` — sans aucun avertissement au build.
- **Pas de `export const runtime` dans une route**, incompatible avec `cacheComponents: true` (le build échoue). Node est déjà le runtime par défaut : il n'y a rien à déclarer.
- **Le `Link` de `@/i18n/navigation` n'accepte pas `params`** tant que `routing` n'a pas de table `pathnames`. Pour une route dynamique, écrire un gabarit : ``href={`/admin/commandes/${id}`}``.
- **`prisma migrate dev` efface les données dès qu'il voit une dérive**, même quand son message ressemble à une simple suggestion (« You may use prisma migrate reset »). Sur la base Docker en ordre, il ne fait rien de tel : vérifié le 17 déc., il répond « Already in sync » et les 64 produits sont toujours là. Mais avant de le lancer sur une base qui porte des données, prendre un `pg_dump`, et pour simplement regarder l'état se contenter de `prisma migrate status` et `prisma migrate diff`, qui ne touchent à rien. Pour recoller l'historique après coup : `prisma migrate resolve --applied <migration>`.
- **La base jetable n'est créée par personne d'autre que `prisma/init/02-base-jetable.sql`.** Dès qu'une `shadowDatabaseUrl` est fournie explicitement — c'est le cas ici — Prisma ne crée pas `sen_marche_shadow`, il se contente d'en vider le schéma, et `docker-compose.yml` ne crée que `sen_marche`. Sans ce script, `pnpm db:migrate` échoue d'entrée. Les scripts d'init ne tournent qu'au premier démarrage du conteneur : sur un volume déjà en place, créer la base à la main.
- **`SHADOW_DATABASE_URL` est facultative depuis le 18 déc.** : `prisma.config.ts` la lisait avec `env()`, et son absence faisait échouer **toutes** les commandes prisma, y compris `migrate deploy` en préproduction. Elle est désormais lue par `process.env` ; en local, la garder pour `migrate dev`.
- **`--skip-seed` n'existe plus** sur Prisma 7 : `pnpm db:reset` était cassé, il est redevenu `prisma migrate reset --force` (le seed est déclaré dans `prisma.config.ts`, il part tout seul).

## Recette et préproduction (18 déc. 2026)
Voir `docs/11_RECETTE_ET_DEPLOIEMENT.md` (bilan des sprints 0 à 3, mise en ligne, ce qui reste à fournir).
- **`RECETTE_CODES`** (`features/auth/recette.ts`) : numéros qui se connectent avec un code fixe, sans SMS ; **`PAIEMENT_DEMO=1`** (`features/paiement/demo.ts`) : paiement fictif, prestataire `DEMO`, aucun argent. Les deux vivent dans les variables de l'hébergeur et **se retirent avant l'ouverture au public**. Un paiement `DEMO` ne contacte jamais Wave ni PayDunya, remboursement compris.
- **`pnpm admin:premier +221XXXXXXXXX Prénom`** donne `SUPER_ADMIN` sur une base neuve (aucun mot de passe).
- **Retours à l'utilisateur** : `components/layout/Retour.tsx` transforme tout `role="status"` / `role="alert"` apparu dans la page en toast. Une erreur se pose en `role="alert"` (ou en `text-piment`) ; un texte « en cours… » (terminé par `…`) ou marqué `data-sans-toast` n'en produit pas. Pour un toast explicite : `notifier()` ; pour un toast après rechargement : `annoncer()` (`components/layout/annonces.ts`).
- **Confirmations** : `data-confirmer` sur un bouton ou un formulaire ouvre `Confirmations.tsx` ; `data-confirmer-titre`, `data-confirmer-bouton`, `data-danger` en option. Pas de `data-confirmer` sur un bouton qui est déjà lui-même la confirmation.
- **Ton** : le parcours client tutoie ; pages légales et tableau de bord vouvoient.

## Animations (19 déc. 2026)
- **Intro** (`components/motion/IntroSite.tsx`) : le nom du site s'écrit lettre par lettre puis le rideau se lève ; une fois par session (`sessionStorage` `sm-intro`), sautée si mouvement réduit ou `saveData`, interrompue par un clic ou une touche.
- **Révélations au défilement** (`components/motion/Revelation.tsx` + `styles/revelation.css`) : poser `data-reveal` (variantes `gauche`, `droite`, `zoom`, `doux`) ou `data-reveal-cascade` sur un parent ; les sections de l'accueil sont prises d'office. Entrée en montant, sortie par le haut. Un seul `IntersectionObserver`, qui n'écrit sur un nœud qu'**après son hydratation** (sinon erreur d'hydratation sur les blocs streamés). Plus de `animation-timeline: view()` (absent de Firefox).
- Titres de section : `MotsReveles` (mots qui montent d'un masque, texte complet en `sr-only`).

## Commandes
```
pnpm dev            # lancer
pnpm db:migrate     # prisma migrate dev
pnpm db:seed        # seed depuis data/*.json
pnpm lint && pnpm typecheck && pnpm test
```

## Dépôt (17 déc. 2026)
`git@github.com:khalil731/senmarche_front.git`, branche `main`. Le back est `senmarche_back`, **vide des deux côtés** à ce jour.

L'authentification passe par **SSH** (`~/.ssh/nafia_github`, déjà chargée dans l'agent) : `ssh -T git@github.com` répond « Hi khalil731! ». **Aucun jeton n'est stocké dans le dépôt, et il ne doit jamais y en avoir** — ni dans un fichier, ni dans l'URL d'un dépôt distant, où il finirait dans `.git/config` et dans l'historique des commandes. Si un jeton est nécessaire un jour (Actions, CI), il va dans les secrets GitHub ou dans un gestionnaire d'identifiants hors du dépôt, jamais ici.

Le dossier de travail a vécu sans `.git` du 15 au 17 déc. : ce travail est entré en **un seul commit** posé sur la pointe de `main`, pas en histoire parallèle. La branche `import-local-17dec` garde l'import d'origine, elle peut être supprimée une fois `main` poussée.

## Comment me demander une tâche
« Implémente la tâche 1.6 du fichier SPRINTS (Je cuisine…). Respecte CLAUDE.md. »
