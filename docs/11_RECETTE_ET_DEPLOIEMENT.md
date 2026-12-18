# 11 — Recette du 18 décembre 2026 et mise en préproduction

Ce document dit où en est Sen Marché à la fin du sprint 3, comment mettre la préproduction en ligne
pour la commanditaire, et ce qui reste à fournir, par qui.

---

## 1. Bilan Sprint 0 → Sprint 3

Légende : ✅ fait et testé · ⚠️ fait mais jamais exécuté pour de vrai · ⏸️ suspendu par décision ·
🚧 bloqué par une réponse attendue · ⏳ à faire hors code.

### Sprint 0 — Fondations

| Tâche | État |
|---|---|
| 0.1 Demandes Wave, Orange Money / agrégateur, SMS, domaine | ⏳ **toujours en cours** : c'est ce qui bloque le vrai paiement et les vrais SMS |
| 0.2 à 0.6 Projet, base, outils, thèmes, données | ✅ |
| 0.7 Hébergement Vercel, variables, Sentry | ⏳ **à faire** (§ 3 ci-dessous) |

### Sprint 1 — Catalogue et identité visuelle

| Tâche | État |
|---|---|
| 1.1 à 1.8 Layout, accueil animé, catalogue, fiches, Je cuisine…, recherche, fr/en | ✅ — accueil **refait le 18 déc.** (§ 4) |
| 1.9 Pages légales | ⚠️ tout est publié sauf la garantie « Bonne teinte » (🚧 § 7 du cadrage) |
| 1.10 et 1.11 Partenaires, « Devenir partenaire » | ✅ en ligne, mais **contredit la décision 5.2** (« on ne recrute pas ») : à requalifier ou masquer par la commanditaire |

### Sprint 2 — Compte, panier, livraison, paiement

| Tâche | État |
|---|---|
| 2.1 à 2.5, 2.8 à 2.10 Connexion par code, accueil du compte, carte, adresses, panier, commandes, suivi, profil | ✅ testés dans le navigateur le 18 déc. |
| 2.6 Paiement Wave | ⚠️ code complet, **jamais exécuté** : aucune clé, même de test |
| 2.7 Paiement Orange Money (PayDunya) | ⚠️ idem |

### Sprint 3 — Tableau de bord et fidélité

| Tâche | État |
|---|---|
| 3.1 à 3.11 Rôles, KPI, commandes, produits, plats, utilisateurs, fidélité, promos, espace livreur, journal | ✅ |
| 3.19 Annulation sous 10 min | ✅ testée : commande remboursée, stock remis |
| 3.20 Accord sur un remplacement | 🚧 fonctionne, mais le règlement de la différence reste manuel et le client n'est prévenu par aucun SMS (sprint 4) |
| 3.21 Réclamation avec photos sous 30 min | ✅ testée : photo déposée par le client, vue et tranchée par le gestionnaire |
| 3.22 Remboursement réel chez Wave / PayDunya | ⚠️ code complet, **jamais exécuté** (pas de clé) |
| 3.12, 3.13, 3.15 à 3.18 Partenaires, reversements, espace `/vendeur` | ⏸️ suspendus (décisions 5.1, 5.2, 5.6) |
| 3.14 Nuancier fonds de teint | 🚧 attend le § 7 du cadrage |

### Ce qui a été vérifié le 18 décembre, dans le navigateur

Chaque rôle de démonstration a été ouvert, sur mobile (375 px) et sur ordinateur :

- **Client** : connexion → toast de bienvenue ; ajout au panier ; adresse ajoutée depuis le panier
  avec retour automatique au panier ; paiement de démonstration → « Paiement confirmé » ; suivi ;
  annulation sous 10 minutes → « Commande remboursée » ; réclamation avec photo après livraison ;
  déconnexion → fenêtre de confirmation → toast.
- **Super administrateur** : KPI, passage en préparation, affectation du livreur, passage en livraison.
- **Livreur** : sa tournée seulement ; un mauvais code est refusé ; le bon code passe la commande en
  « Livrée ».
- **Gestionnaire** : ne voit que ses sections ; voit la photo du client et tranche la réclamation.
- **Agent terrain** : Produits et Plats seulement ; toute autre adresse du tableau de bord répond 404.
- **Vendeur** : arrive sur son espace client (l'espace vendeur est gelé, décision 5.2).
- **Administrateur** : utilisateurs, profils d'agents, journal.
- **Anglais** et largeurs **360, 768, 1280, 1920 px** : aucune page de l'accueil ne déborde.
- **Chaîne complète** : `pnpm lint` (0 avertissement), `pnpm typecheck`, `pnpm test`
  (309 tests), `pnpm build` (128 pages) : tout passe.

---

## 2. Comment la commanditaire entre dans la préproduction sans SMS ni paiement réel

Tant que les SMS et les paiements ne sont pas branchés (tâche 0.1), deux interrupteurs **de recette**
permettent de tout tester. Ils vivent dans les variables de l'hébergeur, **jamais dans le dépôt**, et
**se retirent avant l'ouverture au public**.

| Variable | Effet |
|---|---|
| `RECETTE_CODES="+221770000001=482915,+221770000002=903114"` | pour ces numéros seulement, aucun SMS ne part : le code attendu est celui de la liste. Tout le reste du contrôle s'applique (expiration, essais, blocage, rôles relus en base). |
| `PAIEMENT_DEMO=1` | le panier propose « Démo (gratuit) » : la commande passe payée **sans aucun prélèvement**, avec la mention « Paiement de démonstration » dans son historique. Un remboursement de démonstration ne contacte aucun prestataire. |

**Connexion par e-mail (Brevo, offre gratuite)** — dès que `BREVO_API_KEY` (clé API v3, pas la
clé SMTP) et `SENMARCHE_MAIL_FROM` (expéditeur validé dans Brevo) sont renseignées, la page de
connexion propose l'onglet **E-mail** : tout compte qui porte déjà une vraie adresse reçoit un code
à 6 chiffres dans un e-mail aux couleurs de Sen Marché. Le super administrateur saisit l'e-mail en
créant un compte d'équipe : l'invitation part aussitôt, et la personne n'a besoin d'aucun SMS ni code
de recette. Aucun compte ne se crée par e-mail : un nouveau client s'inscrit toujours par téléphone.

Les codes de recette se choisissent au hasard (6 chiffres) et se transmettent à la commanditaire de
vive voix ou par message privé, pas dans un document partagé.

**Premier super administrateur** — sur une base neuve, personne n'a de droits. Une fois la base
migrée :

```bash
DATABASE_URL="…base de préproduction…" pnpm admin:premier +221XXXXXXXXX Prénom adresse@exemple.com
```

L'adresse e-mail est facultative ; avec elle, la commanditaire peut se connecter par code e-mail.

Le numéro reçoit `SUPER_ADMIN` (sans mot de passe) ; elle se connecte ensuite avec son numéro et son
code de recette (ou par e-mail), puis crée elle-même les comptes de son équipe dans `/admin/utilisateurs`.

---

## 3. Mise en ligne sur Vercel — pas à pas

1. **Base PostgreSQL** hébergée (Neon, Supabase ou Vercel Postgres). Créer deux bases : la base
   principale. La base « shadow » n'est plus exigée (`SHADOW_DATABASE_URL` facultative depuis le
   18 déc.) : `migrate deploy` n'en a pas besoin.
2. **Projet Vercel** relié au dépôt `khalil731/senmarche_front`, branche `main`. Build par défaut
   (`next build`), `postinstall` génère le client Prisma.
3. **Variables d'environnement** (onglet *Settings → Environment Variables*, environnement
   *Preview* et *Production*) :

   | Variable | Valeur |
   |---|---|
   | `DATABASE_URL` | URL de la base (`SHADOW_DATABASE_URL` inutile en ligne) |
   | `BREVO_API_KEY`, `SENMARCHE_MAIL_FROM` | clé API Brevo et expéditeur validé : connexion et invitations par e-mail |
   | `BETTER_AUTH_SECRET` | `openssl rand -base64 32`, différent du local |
   | `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` | **l'adresse exacte du site** (`https://…vercel.app` ou le domaine). Si elle diffère, la déconnexion et la connexion répondent 403 |
   | `CRON_SECRET` | `openssl rand -hex 32` |
   | `NEXT_PUBLIC_WHATSAPP_NUMBER` | numéro du service client |
   | `RECETTE_CODES`, `PAIEMENT_DEMO` | § 2 — préproduction seulement |
   | `SENTRY_DSN` | quand le compte Sentry existe |
   | Wave, PayDunya, SMS | vides tant que la tâche 0.1 n'a pas abouti |

   Ne jamais mettre `SENMARCHE_DEMO=1` en ligne : les boutons de comptes de test n'y apparaîtraient
   pas de toute façon (ils exigent `localhost`), mais la variable n'a rien à y faire.
4. **Migrations** depuis un poste, sur la base hébergée : `pnpm exec prisma migrate deploy`
   (jamais `migrate dev` sur une base distante), puis `pnpm db:seed` pour le catalogue de départ,
   puis `pnpm admin:premier …` (§ 2).
5. **Tâches planifiées** (`vercel.json`) : commandes expirées et remplacements toutes les 5 min,
   remboursements en attente toutes les 15 min, images orphelines chaque nuit. ⚠️ Le plan gratuit
   de Vercel n'accepte qu'**une exécution par jour** : il faut le plan Pro, ou un service de cron
   externe qui appelle ces adresses avec l'en-tête `Authorization: Bearer $CRON_SECRET`.
6. **Vérifier en ligne** : accueil sur téléphone, connexion avec un code de recette, commande de
   démonstration, annulation, déconnexion.

**Avant l'ouverture au public** : retirer `RECETTE_CODES` et `PAIEMENT_DEMO`, brancher les SMS,
passer une vraie commande de 100 FCFA (tâche 4.9), vérifier que « Démo (gratuit) » a disparu du panier.

---

## 4. Ce qui a été ajouté ou changé le 18 décembre

À garder par défaut ; tout peut être retiré sur simple demande.

**Page d'accueil (refaite)**
- héros animé : badge « Bêta · livraison à Dakar », titre lettre à lettre, mots qui défilent (riz
  parfumé, poisson frais…), photo du marché en orbite avec bulles produits, deux boutons d'action ;
- bandeau défilant des engagements ; chiffres clés comptés en direct depuis la base ;
- sections nouvelles : rayons en photos, plat vedette « Je cuisine… » avec ingrédients cochés,
  « Comment ça marche » en 4 étapes, nos engagements (règles actées seulement), Teranga Points et
  régions livrées, FAQ et appel final ;
- apparition au défilement **sans JavaScript**, désactivée si l'appareil demande moins de mouvement
  ou économise ses données ; tout reste lisible sans animation.

**Retours à l'utilisateur**
- toasts empilés (succès, erreur, info) avec barre de temps ; un message d'erreur n'apparaît plus
  jamais en vert, un message « en cours… » ne produit plus de faux « C'est fait » ;
- toast « Tu es bien connecté(e) » à la connexion, « Déconnexion réussie » à la sortie ;
- fenêtre de confirmation avant déconnexion, et des fenêtres plus claires partout ailleurs
  (« « Enregistrer » ? » avec un bouton qui répète l'action) ;
- l'annonce de l'administratrice ne s'ouvre que si elle en a publié une.

**Parcours client**
- après connexion, retour à la page d'où l'on venait (panier, par exemple) ;
- depuis le panier, « Gérer mes adresses » ramène au panier une fois l'adresse enregistrée ;
- les régions non encore livrées sont grisées (« Thiès · bientôt ») dans le formulaire d'adresse,
  au lieu d'un refus découvert au paiement ;
- écran « Paiement confirmé » refait : icône animée, confettis légers, « Et maintenant ? »
  (préparation, livraison, code à donner au livreur, annulation possible 10 min) ;
- tutoiement harmonisé sur tout le parcours client (avis, panier, fidélité, remplacement,
  réclamation, annulation) ; les pages légales et le tableau de bord restent au vouvoiement ;
- catalogue mobile : prix et filtres repliés dans « Prix et filtres » ; en-tête qui ne déborde plus
  entre 768 et 1279 px.

**Recette et déploiement**
- codes de connexion fixes (`RECETTE_CODES`), paiement de démonstration (`PAIEMENT_DEMO`, nouvelle
  valeur `DEMO` du prestataire de paiement, migration `20261218200000_paiement_demo`) ;
- script `pnpm admin:premier` ;
- 7 tests ajoutés (`tests/recette.test.ts`).

---

## 5. Ce qui reste à fournir

### Par Ibrahima (technique et comptes)

- [ ] Compte **Vercel** et base PostgreSQL hébergée (§ 3) — **pour la préproduction de demain**
- [ ] Choisir les numéros et codes de recette, lancer `pnpm admin:premier` pour la commanditaire
- [ ] Compte **Sentry** (suivi des erreurs)
- [ ] Clés **Wave Business** (test puis production) et **PayDunya** (Orange Money) — tâche 0.1
- [ ] Compte **Brevo** (gratuit) : valider l'expéditeur, créer une clé API v3, la poser dans
      les variables de l'hébergeur (jamais dans le dépôt ni dans un chat)
- [ ] Fournisseur **SMS** (Orange SMS API ou Brevo SMS payant) — sans lui, seuls les numéros de
      recette et les comptes qui portent un e-mail peuvent se connecter ; aucun nouveau client ne
      peut s'inscrire
- [ ] **Nom de domaine**, puis mettre à jour `BETTER_AUTH_URL` et `NEXT_PUBLIC_APP_URL`
- [ ] Plan Vercel Pro ou cron externe (§ 3, point 5)
- [ ] Numéro WhatsApp du service client
- [ ] Passer en revue ce document et les commits de recette avant de pousser sur `main`

### Par la commanditaire (décisions — voir § 5 du document 10)

- [ ] **Catalogue réel** : prix, photos, disponibilités (les prix actuels sont indicatifs)
- [ ] **6.1** Teranga Points : niveaux, expiration, points en cas de remboursement
- [ ] **5.5 / 5.6** prix d'achat, marge, paiement des fournisseurs
- [ ] **3.7** total affiché quand le poids réel diffère
- [ ] **§ 7** conseiller teint (sinon il sort de la bêta au 31 décembre) et garantie « Bonne teinte »
- [ ] **1.4** qui relit le wolof (synonymes de recherche, futurs enregistrements audio)
- [ ] **7.6 / CDP** textes de consentement et déclaration à la Commission de protection des données
- [ ] **4.1 / 4.5** effectifs de préparation et de livraison, engagement de fraîcheur
- [ ] **8.1** le thème Beauté doit-il dépendre du genre ? **8.2** infos obligatoires, connexion Google
- [ ] **4.3** garder le code de remise à 4 chiffres ? que faire si le client est absent ?
- [ ] **3.6** confirmer le délai de réclamation de 30 minutes
- [ ] **Pages partenaires** (« Devenir partenaire », annuaire, bandeau du pied de page) : les garder,
      les renommer en « fournisseurs », ou les masquer — elles parlent encore de recrutement
- [ ] Les indicateurs de succès de la bêta (8.4)

### Points relevés pendant la recette, non bloquants

- Les fenêtres de confirmation du tableau de bord reprennent le libellé du bouton ; quelques-unes
  ont encore leur texte écrit en dur en français (profils, tarifs, promos, barème, plats) : à passer
  dans `fr.json` / `en.json`.
- Les boutons de changement d'état de commande portent le nom de l'état d'arrivée (« Commande en
  préparation ») plutôt qu'un verbe (« Passer en préparation »).
- La chronologie du suivi client ne montre que les étapes passées, pas celles à venir.
- Les KPI comptent les paiements de démonstration : vider la base de préproduction avant
  l'ouverture, ou repartir d'une base neuve.
- Les boutons « comptes de test » (local seulement) ignorent la page de retour après connexion.
- Le site AgileWay cité en référence (agileway.sn) ne répondait pas, et www.agileway.sn est une page
  WordPress vide : la refonte de l'accueil n'a pas pu s'en inspirer directement.
