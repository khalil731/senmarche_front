# SEN MARCHÉ — Architecture technique

## 1. Stack retenue

| Couche | Choix | Pourquoi |
|---|---|---|
| Framework | **Next.js** (App Router, dernière version stable) + **React** + **TypeScript** | Rendu serveur (SEO, rapidité en 3G/4G), Server Actions, une seule base de code front + back |
| Style | **Tailwind CSS** + **shadcn/ui** (Radix) | Rapide, cohérent, accessible, thèmes par variables CSS |
| Animations | **Motion** (ex-Framer Motion) + **GSAP** (motifs en continu, ScrollTrigger) + **Lottie** (illustrations animées) | Les « animations de fous » demandées, en restant fluides |
| État client | **Zustand** (panier, thème, préférences) + **TanStack Query** (cache données) | Léger |
| Formulaires | **React Hook Form** + **Zod** | Validation partagée front/back |
| Base de données | **PostgreSQL** (Neon ou Supabase) + **Prisma** | Relationnel, recherche plein texte, extension `pg_trgm` |
| Authentification | **Better Auth** (ou Auth.js) — téléphone + OTP, Google | Pas de mot de passe à retenir |
| Paiement | **Wave Checkout API** + **Orange Money Web Payment** (ou agrégateur PayDunya / PayTech) | Les deux moyens de paiement dominants au Sénégal |
| Images | **Cloudinary** (ou UploadThing) + `next/image` | Compression auto AVIF/WebP |
| Carte | **SVG maison** (14 régions, données OCHA simplifiées avec mapshaper) + **MapLibre GL** (épingle d'adresse, tuiles OSM stylisées) | Carte « à nous », légère et animable |
| PWA | **Serwist** (service worker), Web App Manifest, Web Push | Installation sur téléphone, hors-ligne partiel |
| i18n | **next-intl** | FR + Wolof |
| Graphiques admin | **Recharts** + **TanStack Table** | Dashboard |
| IA | API LLM (Claude) via route serveur | Conseiller « Je cuisine » |
| Conseiller teint | **MediaPipe Face Landmarker** (navigateur) + colorimétrie CIELAB / CIEDE2000 (`culori`) | Analyse du teint sur le téléphone, sans envoyer la photo |
| Qualité | ESLint, Prettier, Vitest, Playwright | Tests unitaires + parcours critiques |
| Observabilité | Sentry (erreurs), PostHog ou Plausible (analytics) | |
| Hébergement | Vercel | Déploiement continu depuis GitHub |

## 2. Structure du projet

```
sen-marche/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts                  # lit data/*.json
├── data/                        # plats.json, produits-marche.json, regions-senegal.json
├── public/
│   ├── audio/wo/                # audios wolof (mp3/ogg courts)
│   ├── map/senegal-regions.svg  # carte maison
│   ├── lottie/
│   └── icons/                   # icônes PWA
├── src/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── (shop)/
│   │   │   │   ├── page.tsx                 # accueil
│   │   │   │   ├── marche/[[...slug]]/      # univers Marché + catégories
│   │   │   │   ├── beaute/[[...slug]]/      # univers Beauté
│   │   │   │   ├── produit/[slug]/
│   │   │   │   ├── je-cuisine/              # liste des plats
│   │   │   │   ├── je-cuisine/[slug]/       # page plat → liste d'ingrédients
│   │   │   │   ├── panier/
│   │   │   │   ├── commande/                # adresse, créneau, paiement
│   │   │   │   ├── commande/[id]/suivi/
│   │   │   │   └── compte/                  # profil, adresses, points, historique
│   │   │   ├── (auth)/connexion/ , bienvenue/   # OTP + onboarding
│   │   │   ├── admin/                       # dashboard (rôles)
│   │   │   ├── vendeur/                     # espace vendeur
│   │   │   └── livreur/                     # espace livreur
│   │   └── api/
│   │       ├── payments/wave/webhook/route.ts
│   │       ├── payments/orange/notify/route.ts
│   │       └── ai/cuisine/route.ts
│   ├── components/
│   │   ├── ui/                  # shadcn
│   │   ├── motion/              # WaxPattern, PageTransition, FlyToCart, Confetti…
│   │   ├── map/                 # SenegalMap.tsx, AddressPicker.tsx
│   │   ├── shop/                # ProductCard, DishCard, IngredientList, CartDrawer…
│   │   ├── a11y/                # SpeakButton (🔊), BigButton, PictoLabel
│   │   └── admin/
│   ├── features/                # logique métier par domaine
│   │   ├── cart/  orders/  payments/  loyalty/  dishes/  catalog/  delivery/
│   ├── lib/                     # prisma, auth, rbac, money (FCFA), wave.ts, orange.ts
│   ├── config/site.ts           # nom de l'app, couleurs, contacts, paramètres fidélité
│   ├── messages/fr.json, wo.json
│   └── styles/tokens.css
└── tests/
```

## 3. Thèmes dynamiques (genre + univers)

Le thème est un attribut sur `<html>` : `data-universe="marche|beaute"` et `data-gender="f|m|x"`.
Les tokens CSS (voir `design/tokens.css`) changent les variables `--primary`, `--accent`, `--surface`…
- Univers Marché → vert/mangue pour tout le monde.
- Univers Beauté → rose si `f`, bleu nuit/cuivre si `m`, sable/or si `x`.
Transition : `view-transition` API + cercle qui s'étend depuis le bouton cliqué (Motion).

## 4. Flux de paiement (aucun paiement à la livraison)

```
Client            App (serveur)                   Wave / Orange Money
  │ Valider panier  │                                    │
  │───────────────▶ │ crée Order(EN_ATTENTE_PAIEMENT)    │
  │                 │ réserve le stock (30 min)          │
  │                 │ POST session de paiement ────────▶ │
  │                 │ ◀──────── URL de paiement + id     │
  │ ◀── redirection │                                    │
  │ paie dans l'app Wave / OM ─────────────────────────▶ │
  │                 │ ◀──── webhook / notification signée│
  │                 │ vérifie signature + GET statut ──▶ │
  │                 │ Order → PAYEE, Payment → SUCCES    │
  │ retour success_url → page suivi (statut lu en base)  │
```

Règles :
1. **Ne jamais** marquer une commande payée sur la seule base du retour navigateur (`success_url`) : toujours vérifier côté serveur (webhook signé et/ou appel GET du statut).
2. Montants en **FCFA entiers** (`Int`), jamais de décimales ni de `Float`.
3. `client_reference` = id de la commande → idempotence (un webhook reçu deux fois ne crédite pas deux fois).
4. Commande non payée après 30 min → `ANNULEE`, stock libéré (cron Vercel).
5. Remboursements via l'API (Wave propose un endpoint de remboursement de session) déclenchés uniquement par un admin.

Wave : `POST https://api.wave.com/v1/checkout/sessions` (amount, currency `XOF`, success_url, error_url, client_reference) → `wave_launch_url`. Vérification : `GET /v1/checkout/sessions/:id`. Documentation : docs.wave.com/checkout.
Orange Money : OAuth (token) → initialisation Web Payment → URL de paiement → notification + vérification du statut. Documentation : developer.orange.com (Orange Money Web Payment, disponible au Sénégal).

## 5. Rôles et sécurité (RBAC)

`Role` : `CLIENT | VENDEUR | AGENT | LIVREUR | GESTIONNAIRE | ADMIN | SUPER_ADMIN`. Un vendeur est lié à un `Partner` (vendeuse, GIE, producteur, boutique).
- Vérification dans **chaque** Server Action / route API via `requireRole([...])` (le middleware seul ne suffit pas).
- Limitation de débit sur l'OTP (ex. 3 SMS / 10 min / numéro).
- Journal `AuditLog` pour toute action admin.
- Secrets uniquement côté serveur (`WAVE_API_KEY`, `WAVE_WEBHOOK_SECRET`, `OM_CLIENT_ID`…).

## 6. Moteur « Je cuisine… »

Chaque plat a des ingrédients avec une **quantité par personne** et une **unité de cuisine**, liés à un `Product` (ou à une liste de produits candidats).
Algorithme :
1. `quantité = qtéParPersonne × nbPersonnes`, arrondie à l'unité de vente du produit (tas, kg, sachet, pièce).
2. Choix du produit : en stock, puis moins cher, puis local.
3. Si rupture → substitut défini dans le plat.
4. Mode budget : si total > budget, on propose d'abord les variantes économiques (ex. yaboy au lieu de thiof), puis on réduit les ingrédients optionnels, puis on suggère un autre plat moins cher.
5. Le conseiller IA reçoit le catalogue disponible (noms + prix) et ne peut proposer **que** des produits existants.

## 7. Carte du Sénégal

1. Télécharger les limites admin (HDX « Senegal - Subnational Administrative Boundaries », OCHA) ou GADM.
2. Simplifier avec mapshaper (`-simplify 5% keep-shapes`) → exporter en SVG (1 `<path>` par région, `id` = code région).
3. Composant `SenegalMap` : chaque région est un `motion.path` (survol, remplissage animé, pulsation sur les régions livrées), tooltip avec délai/frais, clic → zoom département.
4. Couleurs depuis les tokens (thème courant).

## 8. PWA et performance

- Manifest (nom, icônes 192/512/maskable, couleur de thème), écran de démarrage.
- Cache : pages statiques et images en *stale-while-revalidate*, panier en local, page « hors-ligne » illustrée.
- Animations : uniquement `transform` / `opacity`, `will-change` limité, motifs SVG légers, coupées si `prefers-reduced-motion` ou si connexion lente (`navigator.connection.saveData`).
- Budget : < 200 Ko de JS par page, images < 100 Ko en mobile.

## 9. Variables d'environnement

Voir `.env.example`.

## 10. Conseiller teint « Mon fond de teint idéal »

### Principe
Comparer la couleur de la peau (mesurée sur la photo) aux couleurs **mesurées** de chaque teinte de fond de teint vendue sur Sen Marché, puis proposer la plus proche. Pas besoin d'un gros modèle d'IA : de la colorimétrie bien faite suffit et reste explicable.

### Pipeline (100 % dans le navigateur)
1. **Capture** : caméra frontale (`getUserMedia`), guide à l'écran (ovale du visage, indicateur de lumière), photo de face en lumière naturelle, sans maquillage. Option recommandée : une feuille blanche A4 tenue à côté du visage.
2. **Détection du visage** : MediaPipe Face Landmarker (WebAssembly, gratuit) → points du visage → zones de mesure : joues, front, menton (en évitant yeux, sourcils, lèvres, reflets).
3. **Correction de la lumière** : si la feuille blanche est détectée, balance des blancs à partir d'elle ; sinon, correction « gray-world » plus prudente et confiance affichée plus basse.
4. **Mesure** : conversion sRGB → CIELAB (D65), médiane des pixels de chaque zone, rejet des pixels trop brillants (reflets) ou trop sombres (ombres).
5. **Profil** :
   - Profondeur : angle ITA = atan((L* − 50) / b*) × 180/π → classes très clair / clair / moyen / mat / foncé / très foncé.
   - Sous-ton : à partir de l'angle de teinte h = atan2(b*, a*) et du rapport a*/b* → chaud / neutre / froid / olive.
6. **Correspondance** : distance de couleur **CIEDE2000** entre la peau et chaque teinte du nuancier (`FoundationShade`), filtrée par stock, puis classement. On garde les 3 meilleures et un **score de confiance**.
7. **Sortie gratuite** (ce que l'écran montre) : profil (« Foncé, sous-ton chaud »), produits compatibles (marque, type, couvrance, prix) — **sans le nom ni la référence de la teinte**.
8. **Achat** : le client ajoute « Produit X — teinte choisie pour toi ». La ligne de panier porte l'identifiant de l'analyse (`skinAnalysisId`), et le **serveur** choisit la teinte au moment du paiement (le client ne reçoit jamais l'identifiant de la teinte avant paiement : pas de fuite dans l'API ni dans le HTML).
9. **Révélation** : après paiement vérifié, la confirmation et le suivi affichent la teinte exacte ; l'équipe prépare cette teinte.
10. **Garantie « Bonne teinte »** : bouton « La teinte ne me va pas » sur la commande livrée → échange ou avoir (règles fixées par l'admin).

### Nuancier (à constituer par Sen Marché)
Pour chaque teinte vendue : appliquer une noisette du testeur sur une carte blanche, photographier avec une charte de couleur (ou au minimum une feuille blanche) dans une lumière fixe, mesurer L*a*b*, saisir dans l'admin. À refaire pour chaque nouvelle teinte. C'est ce nuancier maison qui rend la recommandation **propre à Sen Marché**.

### Données et vie privée
- La photo ne quitte jamais le téléphone (aucun upload). Seules les valeurs L*a*b* résumées et le profil sont envoyés, si le client a consenti, pour lui proposer « Racheter ma teinte ».
- Suppression possible à tout moment (« Effacer mon teint »).
- Mention dans la politique de confidentialité et dans la déclaration CDP.

### Option IA (plus tard)
Un modèle de vision (ex. Claude) peut servir de **deuxième avis** (qualité de la photo, lumière, conseils de soin), mais la teinte vient toujours du calcul colorimétrique sur le nuancier : c'est plus fiable, gratuit, et ça ne sort pas la photo du téléphone. Si un jour on l'envoie à un modèle externe, consentement séparé obligatoire.

### Composants
`src/features/shade/` : `CameraCapture.tsx`, `useFaceLandmarks.ts`, `color.ts` (sRGB↔Lab, ITA, CIEDE2000), `matchShades.ts` (serveur), `ShadeResult.tsx`, `ShadeGuarantee.tsx`. Tests unitaires obligatoires sur `color.ts` (valeurs de référence connues).

## 11. Partenaires (vendeuses des marchés, GIE, producteurs)

- Modèle `Partner` (type, marché, GIE, responsable, numéro de reversement, commission, fiabilité) lié aux produits et, optionnellement, à un compte utilisateur `VENDEUR`.
- Un partenaire **peut ne pas avoir de compte** : l'agent terrain (rôle `AGENT`) gère ses produits, prix et stocks depuis son téléphone.
- Commande multi-partenaires : une commande client est découpée en `PartnerOrder` (une par partenaire) pour la préparation, la collecte et le reversement.
- Notifications partenaires : SMS (et WhatsApp en phase 2) avec la liste à préparer et l'heure de passage.
- Reversements : calculés à la livraison (`prix × quantité − commission`), regroupés en `Payout`, payés par Wave / Orange Money, statut suivi dans l'admin.
- Tournée de collecte : liste par marché et par créneau (page imprimable + vue mobile pour le livreur).
