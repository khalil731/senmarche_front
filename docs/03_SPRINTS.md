# SEN MARCHÉ — Backlog par sprint

Estimation en points (1 pt ≈ ½ journée). Priorité : **M** = Must, **S** = Should, **C** = Could.
Chaque tâche est formulée pour pouvoir être donnée telle quelle à Claude (ou Claude Code) pour l'implémentation.

> ⚠️ **Recadrage du 16 décembre 2026.** Les réponses de la commanditaire
> (`docs/10_DECISIONS_COMMANDITAIRE.md`) modifient le modèle commercial et ajoutent trois parcours.
> Les tâches marquées « suspendue » attendent une décision ; leur code existant reste en place.

**Définition de « Terminé » (DoD) pour toute tâche :**
responsive 360 px → 1920 px · aucun texte en dur hors fichiers i18n · TypeScript sans erreur · accessible au clavier · animation respectant `prefers-reduced-motion` · testé sur un Android d'entrée de gamme · déployé sur l'environnement de préproduction.

---

## Sprint 0 — Fondations (8 → 9 déc.) — ✅ clos le 9 décembre 2026

| # | Tâche | Prio | Pts | État |
|---|---|---|---|---|
| 0.1 | Lancer les demandes Wave Business, Orange Money / agrégateur, fournisseur SMS, domaine | M | 1 | ⏳ en cours côté Ibrahima (hors code) |
| 0.2 | Créer le projet Next.js (App Router, TypeScript, Tailwind, ESLint, Prettier), structure de dossiers (voir architecture) | M | 1 | ✅ |
| 0.3 | Brancher PostgreSQL + Prisma, coller `prisma/schema.prisma`, première migration | M | 1 | ✅ |
| 0.4 | Installer shadcn/ui, Motion (Framer Motion), Lucide, Zustand, TanStack Query, React Hook Form + Zod, next-intl | M | 1 | ✅ **arbitré le 16 déc.** : shadcn/ui **écarté** (les composants maison couvrent le besoin ; Radix sera ajouté à la carte si un composant du dashboard l'exige), TanStack Query et React Hook Form **retirés** de `package.json` et du lockfile — ils n'avaient aucun import. Reste installé et utilisé : Motion, Lucide, Zustand, Zod, next-intl |
| 0.5 | Coller les tokens du design system (`design/tokens.css`), polices, 3 thèmes (Marché, Beauté femme, Beauté homme) | M | 1 | ✅ (4 thèmes avec le neutre) |
| 0.6 | Script de seed : régions, catégories, produits, plats depuis `data/*.json` | M | 1 | ✅ |
| 0.7 | Déploiement continu Vercel (préprod + prod), variables d'environnement, Sentry | M | 1 | ⏳ à faire par Ibrahima (comptes) |

## Sprint 1 — Catalogue & identité visuelle (10 → 16 déc.) — ✅ clos le 16 décembre 2026

| # | Tâche | Prio | Pts | État |
|---|---|---|---|---|
| 1.1 | Layout global : header (logo, recherche, panier, compte), barre de navigation mobile en bas (Accueil, Marché, Je cuisine, Cosmétiques et accessoires, Compte), bouton WhatsApp flottant | M | 2 | ✅ |
| 1.2 | **Accueil animé** : hero avec motifs wax animés en continu, sélecteur d’univers (Marché / Cosmétiques et accessoires) avec transition de couleur plein écran, carrousel « Produits du moment », « Plats populaires », ventes flash avec compte à rebours | M | 3 | ✅ (animations en CSS, `prefers-reduced-motion` et `saveData` respectés) |
| 1.3 | Pages univers et catégories : grille produits, filtres (prix, origine locale, promo), tri, défilement infini | M | 2 | ✅ (chargement auto par `IntersectionObserver`, lien de repli sans JS, pas de chargement auto en économie de données) |
| 1.4 | Carte produit : photo, nom affiché en français ou anglais, bouton audio 🔊 en wolof, prix FCFA, unité (tas, kg, sachet), badge « Local », « De saison », « Promo », ajout panier avec animation « vol vers le panier » | M | 2 | ✅ |
| 1.5 | Page produit : galerie, sélecteur de quantité/unité, produits similaires, avis | M | 2 | ✅ — **dépôt d'avis ajouté le 16 déc.** : réservé au client à qui le produit a été livré, un avis par produit (modifiable), moyenne recalculée dans la même transaction |
| 1.6 | **Je cuisine…** : liste des plats (cartes illustrées), page plat avec quantité par produit, budget, liste d'ingrédients cochables, substituts, « Tout ajouter au panier » | M | 3 | ✅ |
| 1.7 | Recherche instantanée tolérante aux fautes (pg_trgm) + synonymes wolof (« ceeb » → riz) | M | 2 | ✅ — **107 synonymes** au lieu de 6 depuis le 16 déc. ; six graphies courtes du ceebu jën ajoutées le 17 déc. après mesure sur la base (« tiebou » ne ramenait rien, « thiebou » ramenait Thiou et Thiéré), et une sous-chaîne exacte passe désormais devant une ressemblance floue dans le score ; graphies **à faire relire par une locutrice** (question 1.4 du cadrage) |
| 1.8 | Internationalisation écrite FR / EN ; audio wolof conservé | S | 1 | ✅ (527 clés à parité stricte fr/en, vérifiée par test) |
| 1.9 | Pages légales (CGV, confidentialité, livraison, remboursement, garantie « Bonne teinte »), FAQ | S | 1 | ⚠️ CGV, confidentialité, livraison, aide ✅ ; **remboursement publié le 16 déc.** (décisions 3.3, 3.4, 3.6, 2.4) ; **garantie « Bonne teinte » en attente du § 7 du cadrage** |
| 1.10 | **Partenaires** : annuaire public des partenaires et profils sans association visible aux produits ; filtre GIE réservé au Marché | M | 2 | ✅ fiches, filtre GIE, et **page `/partenaires` livrée le 16 déc.** : grille paginée (30 par page, 20 pages au plus), aperçu de 6 profils sur l'accueil, carte partagée `VignettePartenaire`, lien en pied de page. Le vocabulaire « partenaire » reste celui de l'interface tant que la commanditaire n'en a pas choisi un autre |
| 1.11 | **Page publique « Devenir partenaire »** : explication du modèle partenariat (le client achète à Sen Marché, prix de cession + marge, reversement Wave), avantages, contrat résumé, FAQ vendeuses/GIE, bouton « Je veux vendre mes produits » (vers le formulaire du sprint 3) + lien en pied de page | M | 2 | ✅ page livrée ; **formulaire de prise de contact livré le 16 déc.** (`/devenir-partenaire/demande`) : type, nom, téléphone, lieu, message, case d'accord → dossier `EN_ATTENTE_VALIDATION` / `AUTO_INSCRIPTION`. Ni contrat, ni numéro de reversement, ni délai promis. Anti-spam : une demande par numéro tant qu'un dossier est ouvert + 30 demandes/heure au plus — **l'OTP viendra avec 3.15** |

**Démo fin S1 :** naviguer dans tout le catalogue et générer la liste de courses d'un Ceebu jën pour 6 personnes.

## Sprint 2 — Compte, panier, livraison, paiement (17 → 23 déc.) — ✅ clos le 16 décembre 2026 (revue de code)

| # | Tâche | Prio | Pts | État |
|---|---|---|---|---|
| 2.1 | Authentification par téléphone + OTP SMS (Better Auth ou Auth.js), option Google | M | 2 | ✅ (double limitation de débit : règle Better Auth + table `PhoneOtpRateLimit`) |
| 2.2 | Onboarding en 3 écrans : prénom → genre (thème appliqué en direct avec animation) → localisation | M | 2 | ✅ — le genre reste à confirmer (question 8.1 du cadrage) |
| 2.3 | **Carte du Sénégal SVG maison** (14 régions, animations, statut de livraison par région, zoom département) | M | 3 | ✅ |
| 2.4 | Adresse : géolocalisation, épingle sur carte détaillée (MapLibre), quartier, repère texte, plusieurs adresses | M | 2 | ✅ — conforme à la décision 4.4 (adresse + repère, épingle facultative) |
| 2.5 | Panier (persistant, synchronisé connecté/non connecté), frais de livraison par zone, minimum de commande, créneaux | M | 2 | ✅ — **minimum de commande retiré le 16 déc.** (décision 1.2) ; les créneaux restent à arbitrer avec la décision 4.2 (pas de tournées) |
| 2.6 | **Paiement Wave** : création session checkout côté serveur, redirection / QR, page retour, webhook signé, vérification du statut serveur | M | 2 | ✅ code complet — **jamais exécuté en sandbox**, faute de clés (tâche 0.1) |
| 2.7 | **Paiement Orange Money** (direct ou agrégateur) : init, retour, notification, vérification | M | 2 | ✅ code complet via PayDunya — **jamais exécuté en sandbox** |
| 2.8 | Machine à états commande : `EN_ATTENTE_PAIEMENT → PAYEE → EN_PREPARATION → EN_LIVRAISON → LIVREE` (+ `ANNULEE`, `REMBOURSEE`), expiration auto des commandes non payées (30 min) avec libération du stock | M | 2 | ✅ — n'annule jamais une commande quand le prestataire ne répond pas |
| 2.9 | Suivi de commande client (timeline animée), code de livraison à 4 chiffres | M | 1 | ✅ — code affiché au client en `EN_LIVRAISON` ; **usage à reconfirmer** (réponse 4.3 hors sujet) |
| 2.10 | Profil : infos, genre, langue, adresses, historique, « recommander » | S | 1 | ✅ |

**Démo fin S2 :** inscription → commande → paiement Wave sandbox → commande « Payée ».
**Non rejouée** : il manque les clés Wave sandbox (tâche 0.1) et, depuis le 14 décembre, Node et les
dépendances sur le poste de développement. Au sens strict de la DoD, aucune tâche n'est « Terminée »
tant que la préproduction n'existe pas (tâche 0.7).

## Sprint 3 — Dashboard admin & fidélité (24 → 30 déc.) — recadré le 16 décembre 2026

| # | Tâche | Prio | Pts | État / remarque |
|---|---|---|---|---|
| 3.1 | Layout dashboard (sidebar, thème sombre/clair), protection par rôles côté serveur (middleware + vérification dans chaque action) | M | 2 | ✅ 17 déc. : `features/auth/roles.ts` (pur) + `roles-serveur.ts` (`verifierRole`, `requireRole`, rôles **relus en base** à chaque appel), table `SECTIONS_ADMIN` partagée navigation/garde, layout `(admin)` `noindex`. `transitions.ts` utilise désormais `aLeRole()` |
| 3.2 | KPI d'accueil (CA, commandes, panier moyen, nouveaux clients, paiements réussis) + graphiques (Recharts) + carte des ventes par région | M | 2 | ✅ Code livré le 17 décembre. Courbe quotidienne sur 30 jours et carte des 14 régions en SVG, avec montants consultables en texte. Nouveaux clients et paiements réussis du jour. Le CA suit les commandes encaissées par date de création. |
| 3.3 | Gestion des commandes : liste filtrable, détail, changement de statut, assignation livreur, remboursement | M | 2 | ✅ 17 déc. : liste filtrable et paginée, recherche par numéro ou téléphone, détail complet, changement de statut **par la machine à états**, affectation d'un livreur (rôle vérifié en base), remboursement avec motif obligatoire |
| 3.4 | Gestion produits : CRUD, upload photos (Cloudinary), unités, stock, saisonnalité, **édition des prix en masse** | M | 2 | ✅ Code livré. Produits, photos en base, stock et prix par lot de 25 avec contrôle des droits, des anciens prix et journalisation. |
| 3.5 | Gestion plats : ingrédients, quantités par personne, substituts, audio, photo | M | 2 | ✅ Éditeur livré. Ingrédients, quantités, substituts par slug, photo et URL HTTPS pour le wolof. Lecture sur la fiche plat. La fourniture des enregistrements relève de 4.1. |
| 3.6 | Utilisateurs & rôles (inviter un gestionnaire, un livreur, un vendeur) | M | 1 | ✅ 17 déc. : création de compte depuis le dashboard (prénom, numéro, droits) **sans mot de passe** — la personne se connecte elle-même par code SMS ; attribution des rôles et blocage, avec garde-fous (CLIENT indéboulonnable, ADMIN/SUPER_ADMIN réservés au super admin, ni auto-blocage ni auto-retrait de supervision). Le `SUPER_ADMIN` passe désormais tous les contrôles de rôle |
| 3.7 | **Teranga Points** : crédit automatique à la livraison, niveaux, conversion en réduction au panier, historique des points | M | 2 | ✅ 100 points = 200 FCFA. Bonus de 50 points à la première livraison, 10 par premier avis sur un produit livré, 100 pour le parrain à la première livraison du filleul. |
| 3.8 | Classement des clients fidèles + campagnes (promo ciblée, cadeau) | S | 1 | ✅ 17 déc. : `/admin/fidelite` (classement paginé, cadeau de points plafonné à 10 000 avec motif obligatoire au journal). Promo ciblée : couverte par le `userId` d'un code promo (3.9) |
| 3.9 | Codes promo et ventes flash | S | 1 | ✅ Codes promo et édition des ventes flash. Les horaires suivent Dakar. Le serveur vérifie les conflits et recalcule les prix du panier et de la commande. Une variation du sous-total bloque le nouveau paiement. |
| 3.10 | Espace livreur (mobile) : mes livraisons, appel client, itinéraire, saisie du code | S | 1 | ✅ 17 déc. : groupe de routes `(livreur)`, tournée filtrée par `courierId` **côté serveur**, appel du client, itinéraire `geo:`, confirmation par le code à 4 chiffres (propriété de la commande vérifiée avant le code). ⚠️ Usage du code toujours à confirmer (question 4.3) |
| 3.11 | Journal d'activité admin | C | 1 | ✅ 17 déc. : `/admin/journal`, lecture seule, filtrable par action, paginé — alimenté par les `auditLog` écrits par les actions elles-mêmes |
| 3.12 | **Gestion partenaires & GIE** : inscription par l'agent terrain, validation admin, type, marché, taux de marge, numéro Wave/OM, reversements, ventes par partenaire, suspension | M | 2 | ⏸️ **suspendue** (décisions 5.1, 5.2, 5.6) — à requalifier en « gestion des fournisseurs » : identité, visite de contrôle, prix d'achat, paiements effectués |
| 3.13 | Notifications des commandes aux partenaires par SMS / WhatsApp + **tournée de collecte** par marché | S | 1 | ⏸️ **suspendue** — plus de reversement (5.6) et **pas de tournées** (4.2) |
| 3.14 | **Nuancier fonds de teint** dans l'admin : pour chaque teinte vendue, saisie des valeurs de couleur mesurées, du sous-ton et de la profondeur | M | 1 | 🚧 **bloquée** avec tout le § 7 du cadrage |
| 3.15 | **Auto-inscription du partenaire** : formulaire multi-étapes, OTP, brouillon, contrat horodaté, SMS de confirmation | M | 3 | ⏸️ **suspendue** — « on ne recrute pas de partenaire » (5.2) |
| 3.16 | **File d'instruction des demandes** (admin/agent) : valider / compléter / refuser avec motif, SMS, `AuditLog` | M | 2 | ⏸️ **suspendue** (idem) |
| 3.17 | **Espace partenaire `/vendeur`** : cloisonnement par `partnerId`, proposition de produits, commandes à préparer, reversements | M | 3 | ⏸️ **suspendue** — à rouvrir seulement si un espace fournisseur en lecture seule est décidé (§ 2 du document 10) |
| 3.18 | **Modération des produits proposés** (gestionnaire) : file d'attente, prix public à partir du prix de cession + marge, publication ou refus | M | 2 | ⏸️ **suspendue** — sans proposition de partenaire, le gestionnaire crée directement la fiche (tâche 3.4) |

### Tâches ajoutées par les décisions du 16 décembre

| # | Tâche | Prio | Pts | État |
|---|---|---|---|---|
| 3.19 | **Annulation par le client dans les 10 minutes** suivant le paiement (décision 3.4) : bouton dans le suivi, fenêtre serveur opposable, remboursement intégral, remise en stock, transition `PAYEE → ANNULEE` ouverte au client | M | 2 | ✅ 17 déc. : fenêtre de dix minutes comptée depuis `Payment.verifiedAt`, recalculée côté serveur à chaque appel, remboursement réel puis remise en stock. **Écart assumé** : la machine à états refuse `ANNULEE` quand un paiement est `SUCCES`, la commande finit donc `REMBOURSEE` — l'argent est bien rendu, le libellé diffère du backlog |
| 3.20 | **Accord du client sur un remplacement** (décision 2.4, « non catégorique ») : le préparateur propose un substitut, le client accepte ou refuse par SMS/WhatsApp, remboursement de la différence ou retrait de la ligne, délai au-delà duquel la ligne est retirée | M | 3 | 🚧 Proposition et réponse transactionnelles. Une demande sans réponse expire après 30 minutes. Le traitement planifié toutes les cinq minutes retire la ligne. L’expédition est bloquée si une réponse manque ou si toutes les lignes sont retirées. L’admin voit l’écart brut avant remises. Règlement de la différence manuel. Wave reste limité au prix égal. Notifications prévues au sprint 4. |
| 3.21 | **Réclamation avec photos sous 30 minutes** après la livraison (décision 3.6) : dépôt depuis le suivi, horodatage opposable, traitement par un gestionnaire (remplacement ou remboursement partiel) | M | 3 | ✅ 17 déc. (soir) : dépôt depuis le suivi, fenêtre de 30 min recalculée depuis l'événement `LIVREE`, une réclamation ouverte par commande, traitement dans `/admin/reclamations`. **Photos déposables**, une fois l'envoi de 3.4 en place : jusqu'à 3, prises à l'appareil ou importées, réduites à 1600 px dans le navigateur et envoyées une par une **avant** le formulaire, qui ne transporte que des adresses. Ce qui ouvre le droit d'envoyer n'est pas un rôle mais la commande elle-même — livrée, à ce client, dans la fenêtre, sans réclamation ouverte : `accesReclamation()` sert à la fois la route d'envoi et le dépôt, pour qu'ils ne puissent pas diverger. Une photo de réclamation porte `MediaAsset.scope = RECLAMATION` et n'est servie qu'à son auteur et aux rôles qui traitent les réclamations (404 sinon, cache privé) : une adresse « indevinable » n'a jamais protégé une photo prise chez quelqu'un. Aucune adresse https extérieure n'entre dans `Claim.photos`, et l'action revérifie en base que chaque image appartient bien à ce client. Plafonds : 3 par réclamation, 20 envois par compte et par jour ; une photo abandonnée part au ménage des images orphelines |
| 3.22 | **Remboursement réel chez le prestataire** : appel d'API Wave et PayDunya, statut `REMBOURSE`, idempotence, journal. Socle commun de 3.3, 3.19, 3.20 et 3.21 — **aucun remboursement n'est aujourd'hui exécutable**, seul le statut existe en base | M | 3 | ✅ 17 déc. : modèle `Refund` (`paymentId` unique = idempotence), remboursement Wave (`POST /checkout/sessions/:id/refund`, total uniquement) et déboursement PayDunya (jeton, soumission, relecture du statut), callback vérifié par hash **puis relu chez PayDunya**, cron de reprise toutes les 15 min. ⚠️ **Jamais exécuté** : aucune clé sandbox |

**Démo fin S3 :** l'admin suit ses KPI, traite une commande de bout en bout, un client annule dans les
10 minutes et est remboursé, un autre signale un produit abîmé avec photo et obtient un geste.

### Recette locale du 17 décembre 2026

Les pages du tableau de bord, des produits, des promotions et de création de plat répondent avec le compte de démonstration administrateur. Les tests unitaires passent. Le test PostgreSQL vérifie les prix par lot, le rejet d’un prix périmé, la création et l’édition de ventes flash, les conflits de dates et le journal. Sa transaction est annulée à la fin.

Pour le rejouer sur la base locale après avoir ouvert le compte administrateur avec `pnpm dev:demo`, lancer `TEST_TARIFS_LOCAL=1 node --env-file=.env node_modules/vitest/vitest.mjs run tests/tarifs-local.test.ts`.

La recette de bout en bout reste ouverte. Les clés sandbox Wave et PayDunya manquent. Le modèle Refund limite chaque paiement à un remboursement et la finalisation clôture la commande entière. Ne pas utiliser ce parcours pour un écart partiel. Le nuancier attend le cadrage beauté et les parcours partenaires sont suspendus. La préproduction et les tests Android restent à valider.

### Recette du 18 décembre 2026

Parcours complet rejoué dans le navigateur avec chaque rôle, en mobile et sur ordinateur : commande, paiement de démonstration, préparation, livraison au code, annulation sous 10 minutes, réclamation avec photo, traitement par le gestionnaire. Accueil refait, toasts et confirmations, mode recette (`RECETTE_CODES`, `PAIEMENT_DEMO`) et script du premier super administrateur. Bilan, mise en ligne et reste à fournir : `docs/11_RECETTE_ET_DEPLOIEMENT.md`. Tâche 4.3 entamée : confettis sur l'écran « Paiement confirmé ».

## Sprint 4 — Finitions, accessibilité, lancement (31 déc. → 6 janv.)

| # | Tâche | Prio | Pts | Remarque |
|---|---|---|---|---|
| 4.1 | Audio wolof : lecteur 🔊 sur produits/plats/étapes ; intégration des fichiers enregistrés | M | 1 | le lecteur existe (synthèse de secours) ; **aucun fichier enregistré**, et personne n'est désigné pour valider le wolof (question 1.4) |
| 4.2 | PWA : manifest, icônes, écran d'accueil, cache hors-ligne (Serwist), notifications push | M | 2 | Serwist n'est pas installé, et le dossier `public/` n'existe pas encore |
| 4.3 | Passe « animations de fous » : transitions de page, micro-interactions, motifs animés en continu, confettis à la commande payée, Lottie | M | 2 | socle CSS en place ; GSAP et Lottie ne sont pas installés |
| 4.4 | Performance : images AVIF/WebP, lazy-loading, budget JS, Lighthouse ≥ 90 | M | 1 | — |
| 4.5 | Accessibilité : contraste, tailles, clavier, lecteurs d'écran, mode « gros texte » | M | 1 | éléments impératifs non arbitrés (question 8.3) |
| 4.6 | Conseiller IA « Je cuisine » (budget → plat, conseils) — le mode budget sans IA reste en sprint 1 | C | 2 | — |
| 4.7 | Tests terrain avec 5-10 utilisateurs, corrections | M | 2 | — |
| 4.8 | Saisie du catalogue réel + photos + prix | M | 2 | **activité continue** et non un lot unique : les produits sont renseignés selon les disponibilités (décision 1.3) |
| 4.9 | Passage en production des paiements (clés prod), test d'une vraie commande de 100 FCFA | M | 1 | compte marchand porté par l'admin (décision 3.1) ; **la sandbox n'a jamais été testée** (tâche 0.1) |
| 4.10 | SEO (métadonnées, sitemap, données structurées produits/recettes), analytics | S | 1 | indicateurs de succès non arrêtés (question 8.4) |
| 4.11 | **Conseiller teint v1** : consentement, capture guidée (lumière, feuille blanche), analyse sur l'appareil (MediaPipe), profil + sous-ton, liste des fonds de teint compatibles, **teinte exacte masquée jusqu'au paiement**, révélation sur la confirmation, échange « Bonne teinte » | M | 3 | 🚧 **bloquée** : le § 7 du cadrage est entièrement sans réponse (inclusion, garantie, marques, données, CDP) |
| 4.12 | Tests du conseiller avec 10-15 personnes de teints variés (surtout foncés), réglage des seuils | M | 1 | 🚧 dépend de 4.11 |
| 4.13 | **Page légale « garantie Bonne teinte »** (reste de la tâche 1.9) | S | 1 | 🚧 bloquée avec le § 7 |

> ⚠️ Le sprint 4 est chargé : si besoin, 4.6 (IA cuisine) et 4.10 (SEO) passent juste après le lancement, jamais 4.9.
>
> **Décision attendue pour le 31 décembre au plus tard** : sans réponse au § 7 du cadrage, le
> conseiller teint (4.11, 4.12, 4.13) sort de la bêta. On ne promet pas une teinte, ni une garantie
> d'échange, sur des règles que personne n'a arrêtées — et 4.11 est la seule tâche *Must* du sprint 4
> qu'on puisse encore retirer sans toucher au parcours d'achat.

**Lancement bêta : jeudi 7 janvier 2027.**

---

## Rituels

- **Lundi** : planification (30 min)
- **Chaque jour** : point de 10 min (ou message écrit)
- **Fin de sprint** : démo à la commanditaire (30 min) + rétrospective (15 min)
- Suivi des tâches : GitHub Projects (tableau Kanban : À faire / En cours / En revue / Terminé)
