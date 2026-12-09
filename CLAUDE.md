# CLAUDE.md — Instructions pour coder Sen Marché

Ce fichier se place à la racine du repo. Il donne le contexte à Claude / Claude Code.

## Projet
Sen Marché : PWA e-commerce 100 % sénégalaise (univers Marché alimentaire + univers Beauté), fonctionnalité phare « Je cuisine… » (plat sénégalais → liste d'ingrédients → panier), partenaires locaux (vendeuses des marchés, GIE) qui s'inscrivent en ligne pour vendre **en partenariat** avec l'app, conseiller teint par photo (teinte révélée après achat), paiement Wave / Orange Money uniquement, fidélité Teranga Points, carte SVG du Sénégal, dashboard admin multi-rôles.
Lire d'abord : `docs/01_CAHIER_DES_CHARGES.md`, `docs/04_ARCHITECTURE_TECHNIQUE.md`, `docs/05_DESIGN_SYSTEM.md`.

## Stack
Next.js App Router + React + TypeScript strict · Tailwind + shadcn/ui · Motion + GSAP + Lottie · Prisma + PostgreSQL · Better Auth (OTP téléphone) · next-intl (fr, wo) · Zustand · TanStack Query · RHF + Zod · Serwist (PWA) · MapLibre · Recharts.

## Règles impératives
1. **Argent** : FCFA en `Int`, jamais de `Float`. Formatage via `formatFcfa()` (`1 500 FCFA`).
2. **Paiement** : une commande passe `PAYEE` uniquement après vérification serveur (webhook signé + GET statut). Jamais sur le seul `success_url`. Idempotence par `providerRef`.
3. **Pas de paiement à la livraison.**
4. **Rôles** : `requireRole()` dans chaque Server Action et route API admin/vendeur/livreur.
5. **Textes** : aucun texte en dur ; tout dans `src/messages/fr.json` et `wo.json`.
6. **Thème** : couleurs uniquement via les variables CSS de `styles/tokens.css` (`data-universe`, `data-gender`). Beauté = rose seulement si `gender = F`.
7. **Accessibilité** : toute action = icône + texte ; boutons ≥ 48 px ; `SpeakButton` sur noms de produits/plats ; contraste AA.
8. **Animations** : `transform`/`opacity` seulement ; respecter `prefers-reduced-motion` et `saveData`.
9. **Responsive** : tester 360 px, 768 px, 1280 px, 1920 px.
10. **Server Components par défaut** ; `"use client"` seulement si interaction.
11. Validation Zod partagée front/back pour chaque formulaire.
12. **Conseiller teint** : la photo ne quitte jamais le navigateur ; le nom/la référence de la teinte (`FoundationShade.shadeName`, `sku`, `id`) n'est JAMAIS envoyé au client avant le paiement vérifié (ni dans l'API, ni dans le HTML, ni dans les props) ; seul le serveur choisit la teinte.
13. **Partenaires — partenariat, pas vente directe** : les vendeuses des marchés et les GIE s'inscrivent eux-mêmes en ligne (ou via un `AGENT`), mais **le client achète toujours à Sen Marché** (dépôt-vente, pas marketplace). Donc :
    - `Product.price` (prix public) n'est écrit que par `GESTIONNAIRE`/`ADMIN` ; le partenaire ne renseigne que `Product.costPrice` (prix de cession). Le reversement se calcule sur `OrderItem.unitCostPrice`, figé à la commande.
    - rien n'est public sans double condition : `Product.status = PUBLIE` **et** `Partner.status = VALIDE` — via le helper partagé `publicProductWhere()`, jamais réécrit à la main.
    - aucune coordonnée de partenaire exposée au client (`phone`, `payoutPhone`, `contactName`) ; aucune coordonnée de client exposée au partenaire.
    - dans l'espace `/vendeur` : `requireRole(['VENDEUR'])` **plus** filtrage par `partnerId` résolu côté serveur — jamais un `partnerId` venant du client.
    - un partenaire peut ne pas avoir de compte ; l'agent agit pour lui. Toute commande est découpée en `PartnerOrder`.
14. Commits conventionnels (`feat:`, `fix:`…), une PR par tâche du backlog (`docs/03_SPRINTS.md`).

## Commandes
```
pnpm dev            # lancer
pnpm db:migrate     # prisma migrate dev
pnpm db:seed        # seed depuis data/*.json
pnpm lint && pnpm typecheck && pnpm test
```

## Comment me demander une tâche
« Implémente la tâche 1.6 du fichier SPRINTS (Je cuisine…). Respecte CLAUDE.md. »
