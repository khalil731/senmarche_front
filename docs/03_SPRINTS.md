# SEN MARCHÉ — Backlog par sprint

Estimation en points (1 pt ≈ ½ journée). Priorité : **M** = Must, **S** = Should, **C** = Could.
Chaque tâche est formulée pour pouvoir être donnée telle quelle à Claude (ou Claude Code) pour l'implémentation.

**Définition de « Terminé » (DoD) pour toute tâche :**
responsive 360 px → 1920 px · aucun texte en dur hors fichiers i18n · TypeScript sans erreur · accessible au clavier · animation respectant `prefers-reduced-motion` · testé sur un Android d'entrée de gamme · déployé sur l'environnement de préproduction.

---

## Sprint 0 — Fondations (8 → 9 déc.)

| # | Tâche | Prio | Pts |
|---|---|---|---|
| 0.1 | Lancer les demandes Wave Business, Orange Money / agrégateur, fournisseur SMS, domaine | M | 1 |
| 0.2 | Créer le projet Next.js (App Router, TypeScript, Tailwind, ESLint, Prettier), structure de dossiers (voir architecture) | M | 1 |
| 0.3 | Brancher PostgreSQL + Prisma, coller `prisma/schema.prisma`, première migration | M | 1 |
| 0.4 | Installer shadcn/ui, Motion (Framer Motion), Lucide, Zustand, TanStack Query, React Hook Form + Zod, next-intl | M | 1 |
| 0.5 | Coller les tokens du design system (`design/tokens.css`), polices, 3 thèmes (Marché, Beauté femme, Beauté homme) | M | 1 |
| 0.6 | Script de seed : régions, catégories, produits, plats depuis `data/*.json` | M | 1 |
| 0.7 | Déploiement continu Vercel (préprod + prod), variables d'environnement, Sentry | M | 1 |

## Sprint 1 — Catalogue & identité visuelle (10 → 16 déc.)

| # | Tâche | Prio | Pts |
|---|---|---|---|
| 1.1 | Layout global : header (logo, recherche, panier, compte), barre de navigation mobile en bas (Accueil, Marché, Je cuisine, Beauté, Compte), bouton WhatsApp flottant | M | 2 |
| 1.2 | **Accueil animé** : hero avec motifs wax animés en continu, sélecteur d'univers (Marché / Beauté) avec transition de couleur plein écran, carrousel « Produits du moment », « Plats populaires », ventes flash avec compte à rebours | M | 3 |
| 1.3 | Pages univers et catégories : grille produits, filtres (prix, origine locale, promo), tri, défilement infini | M | 2 |
| 1.4 | Carte produit : photo, nom FR + wolof, bouton 🔊, prix FCFA, unité (tas, kg, sachet), badge « Local », « De saison », « Promo », ajout panier avec animation « vol vers le panier » | M | 2 |
| 1.5 | Page produit : galerie, sélecteur de quantité/unité, produits similaires, avis | M | 2 |
| 1.6 | **Je cuisine…** : liste des plats (cartes illustrées), page plat avec sélecteur de personnes, budget, liste d'ingrédients cochables, substituts, « Tout ajouter au panier » | M | 3 |
| 1.7 | Recherche instantanée tolérante aux fautes (pg_trgm) + synonymes wolof (« ceeb » → riz) | M | 2 |
| 1.8 | Internationalisation FR / Wolof (structure + textes de base) | S | 1 |
| 1.9 | Pages légales (CGV, confidentialité, livraison, remboursement, garantie « Bonne teinte »), FAQ | S | 1 |
| 1.10 | **Partenaires** : badge sur les cartes produits (« Vendeuse du marché Castors », « GIE de femmes »), page partenaire (photo, histoire, produits), filtre « Produits de GIE » | M | 2 |

**Démo fin S1 :** naviguer dans tout le catalogue et générer la liste de courses d'un Ceebu jën pour 6 personnes.

## Sprint 2 — Compte, panier, livraison, paiement (17 → 23 déc.)

| # | Tâche | Prio | Pts |
|---|---|---|---|
| 2.1 | Authentification par téléphone + OTP SMS (Better Auth ou Auth.js), option Google | M | 2 |
| 2.2 | Onboarding en 3 écrans : prénom → genre (thème appliqué en direct avec animation) → localisation | M | 2 |
| 2.3 | **Carte du Sénégal SVG maison** (14 régions, animations, statut de livraison par région, zoom département) | M | 3 |
| 2.4 | Adresse : géolocalisation, épingle sur carte détaillée (MapLibre), quartier, repère texte, plusieurs adresses | M | 2 |
| 2.5 | Panier (persistant, synchronisé connecté/non connecté), frais de livraison par zone, minimum de commande, créneaux | M | 2 |
| 2.6 | **Paiement Wave** : création session checkout côté serveur, redirection / QR, page retour, webhook signé, vérification du statut serveur | M | 2 |
| 2.7 | **Paiement Orange Money** (direct ou agrégateur) : init, retour, notification, vérification | M | 2 |
| 2.8 | Machine à états commande : `EN_ATTENTE_PAIEMENT → PAYEE → EN_PREPARATION → EN_LIVRAISON → LIVREE` (+ `ANNULEE`, `REMBOURSEE`), expiration auto des commandes non payées (30 min) avec libération du stock | M | 2 |
| 2.9 | Suivi de commande client (timeline animée), code de livraison à 4 chiffres | M | 1 |
| 2.10 | Profil : infos, genre, langue, adresses, historique, « recommander » | S | 1 |

**Démo fin S2 :** inscription → commande → paiement Wave sandbox → commande « Payée ».

## Sprint 3 — Dashboard admin & fidélité (24 → 30 déc.)

| # | Tâche | Prio | Pts |
|---|---|---|---|
| 3.1 | Layout dashboard (sidebar, thème sombre/clair), protection par rôles côté serveur (middleware + vérification dans chaque action) | M | 2 |
| 3.2 | KPI d'accueil (CA, commandes, panier moyen, nouveaux clients, paiements réussis) + graphiques (Recharts) + carte des ventes par région | M | 2 |
| 3.3 | Gestion des commandes : liste filtrable, détail, changement de statut, assignation livreur, remboursement | M | 2 |
| 3.4 | Gestion produits : CRUD, upload photos (Cloudinary), unités, stock, saisonnalité, **édition des prix en masse** | M | 2 |
| 3.5 | Gestion plats : ingrédients, quantités par personne, substituts, audio, photo | M | 2 |
| 3.6 | Utilisateurs & rôles (inviter un gestionnaire, un livreur, un vendeur) | M | 1 |
| 3.7 | **Teranga Points** : crédit automatique à la livraison, niveaux, conversion en réduction au panier, historique des points | M | 2 |
| 3.8 | Classement des clients fidèles + campagnes (promo ciblée, cadeau) | S | 1 |
| 3.9 | Codes promo et ventes flash | S | 1 |
| 3.10 | Espace livreur (mobile) : mes livraisons, appel client, itinéraire, saisie du code | S | 1 |
| 3.11 | Journal d'activité admin | C | 1 |
| 3.12 | **Gestion partenaires & GIE** : inscription par l'agent terrain (mobile), validation admin, type, marché, commission, numéro Wave/OM, reversements, ventes par partenaire | M | 2 |
| 3.13 | Notifications des commandes aux partenaires par SMS / WhatsApp + **tournée de collecte** par marché (liste à imprimer ou sur téléphone) | S | 1 |
| 3.14 | **Nuancier fonds de teint** dans l'admin : pour chaque teinte vendue, saisie des valeurs de couleur mesurées, du sous-ton et de la profondeur | M | 1 |

**Démo fin S3 :** l'agent inscrit une vendeuse et un GIE, l'admin valide, crée un produit, reçoit une commande, l'assigne, le livreur valide, le client gagne ses points, la vendeuse voit son reversement.

## Sprint 4 — Finitions, accessibilité, lancement (31 déc. → 6 janv.)

| # | Tâche | Prio | Pts |
|---|---|---|---|
| 4.1 | Audio wolof : lecteur 🔊 sur produits/plats/étapes ; intégration des fichiers enregistrés | M | 1 |
| 4.2 | PWA : manifest, icônes, écran d'accueil, cache hors-ligne (Serwist), notifications push | M | 2 |
| 4.3 | Passe « animations de fous » : transitions de page, micro-interactions, motifs animés en continu, confettis à la commande payée, Lottie | M | 2 |
| 4.4 | Performance : images AVIF/WebP, lazy-loading, budget JS, Lighthouse ≥ 90 | M | 1 |
| 4.5 | Accessibilité : contraste, tailles, clavier, lecteurs d'écran, mode « gros texte » | M | 1 |
| 4.6 | Conseiller IA « Je cuisine » (budget → plat, conseils) — le mode budget sans IA reste en sprint 1 | C | 2 |
| 4.7 | Tests terrain avec 5-10 utilisateurs, corrections | M | 2 |
| 4.8 | Saisie du catalogue réel + photos + prix | M | 2 |
| 4.9 | Passage en production des paiements (clés prod), test d'une vraie commande de 100 FCFA | M | 1 |
| 4.10 | SEO (métadonnées, sitemap, données structurées produits/recettes), analytics | S | 1 |
| 4.11 | **Conseiller teint v1** : consentement, capture guidée (lumière, feuille blanche), analyse sur l'appareil (MediaPipe), profil + sous-ton, liste des fonds de teint compatibles, **teinte exacte masquée jusqu'au paiement**, révélation sur la confirmation, échange « Bonne teinte » | M | 3 |
| 4.12 | Tests du conseiller avec 10-15 personnes de teints variés (surtout foncés), réglage des seuils | M | 1 |

> ⚠️ Le sprint 4 est chargé : si besoin, 4.6 (IA cuisine) et 4.10 (SEO) passent juste après le lancement, jamais 4.11 ni 4.9.

**Lancement bêta : jeudi 7 janvier 2027.**

---

## Rituels

- **Lundi** : planification (30 min)
- **Chaque jour** : point de 10 min (ou message écrit)
- **Fin de sprint** : démo à la commanditaire (30 min) + rétrospective (15 min)
- Suivi des tâches : GitHub Projects (tableau Kanban : À faire / En cours / En revue / Terminé)
