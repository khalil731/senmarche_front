# SEN MARCHÉ — Design system « Visage 100 % sénégalais »

## 1. Direction artistique

**Mots-clés :** marché coloré · wax · Teranga · soleil · généreux · joyeux · fier.
Références visuelles : étals de tomates et de piments du marché Castors, pagnes wax, peintures sous-verre, cars rapides, boubous brodés, céramiques et paniers tressés, couchers de soleil sur la Corniche, baobabs.

Règle d'or : **chaque écran doit pouvoir être reconnu comme sénégalais sans lire un seul mot.**
- Motifs wax/géométriques animés en fond (SVG, très légers, mouvement lent et continu).
- Photos de vrais produits du marché, de vraies mains, de vraies cuisines sénégalaises (bol, ndab, marmite).
- Illustrations : personnages sénégalais (driankés, boubous, jeunes en jean, vendeuses), plats servis dans le bol commun.
- Micro-textes chaleureux mêlant français et wolof : « Dalal ak jàmm ! » (bienvenue), « Jërëjëf ! » (merci), « Ba beneen yoon » (à la prochaine). *À faire relire par un locuteur.*

## 2. Couleurs

### Couleurs de marque (communes)
| Nom | Hex | Usage |
|---|---|---|
| Vert Baobab | `#0B6E4F` | Marque, univers Marché, boutons principaux Marché |
| Jaune Soleil | `#FFC53D` | Accents, badges promo, étoiles |
| Rouge Piment | `#E23D28` | Ventes flash, alertes, prix barrés |
| Sable Lompoul | `#F6EBDD` | Fond clair chaleureux |
| Nuit Dakar | `#14121F` | Texte, fond sombre |
| Blanc Teranga | `#FFFDF9` | Surfaces |

### Univers Marché (tout le monde)
| Nom | Hex |
|---|---|
| Primaire — Vert Baobab | `#0B6E4F` |
| Secondaire — Orange Mangue | `#FF8A00` |
| Accent — Rouge Tomate | `#E8442E` |
| Doux — Vert Bissap feuille | `#D9F2E3` |
| Dégradé héros | `#0B6E4F → #18A15F → #FFB020` |

### Univers Beauté — Femme
| Nom | Hex |
|---|---|
| Primaire — Rose Bissap | `#E0457B` |
| Secondaire — Fuchsia Wax | `#B5179E` |
| Accent — Or Thiouraye | `#D4A24C` |
| Doux — Rose poudré | `#FDE7EF` |
| Dégradé héros | `#FF7EB3 → #E0457B → #B5179E` |

### Univers Beauté — Homme
| Nom | Hex |
|---|---|
| Primaire — Bleu Nuit Gorée | `#1C2B5A` |
| Secondaire — Bleu Océan | `#2E6FD8` |
| Accent — Cuivre | `#C77D3A` |
| Doux — Bleu brume | `#E6ECF8` |
| Dégradé héros | `#0E1A3D → #1C2B5A → #2E6FD8` |

### Beauté — neutre (genre non renseigné)
Sable `#E9D8C0` · Or `#C9A227` · Brun Kola `#6B3E26`.

Tous les couples texte/fond doivent respecter un contraste **WCAG AA (≥ 4,5:1)** pour le texte courant.

## 3. Typographie (SIL Open Font License)

- Titres : **Bricolage Grotesque** (800) — généreuse, expressive.
- Texte : **Plus Jakarta Sans** (400/600) — très lisible sur petit écran.
- Chiffres/prix : Plus Jakarta Sans 800, chiffres tabulaires, taille ≥ 18 px.
- Les deux fichiers `.woff2` (variables, sous-ensemble latin) sont **versionnés**
  dans `src/app/fonts/` et chargés via `next/font/local` : le build ne doit
  dépendre d'aucun accès à fonts.googleapis.com (réseau instable à Dakar).
  Licence dans `src/app/fonts/OFL.txt`.
- Taille de base 16 px mobile, 17 px desktop. Mode « Gros texte » = ×1,25.

## 4. Formes et composants

- Rayons généreux : cartes 24 px, boutons 999 px (pilule).
- Ombres colorées (teinte du thème, pas de gris).
- Boutons principaux : hauteur 52 px mobile, icône + texte, jamais texte seul.
- Cartes produits : photo carrée sur fond coloré doux, prix en très gros, bouton « + » rond.
- Badges : « Local 🇸🇳 », « De saison », « Promo », « Petit prix ».
- Icônes : Lucide + pictogrammes maison (marmite, bol, tas de tomates, pagne, moto Jakarta).

## 5. Animations (« de fous », mais fluides)

| Où | Animation |
|---|---|
| Fond global | Motif wax SVG qui dérive lentement en boucle (GSAP, 60 s) |
| Accueil | Héros : fruits et légumes qui flottent en parallaxe ; titre qui apparaît lettre par lettre |
| Changement d'univers | Cercle de couleur qui s'étend depuis le bouton (Marché vert ↔ Beauté rose/bleu) |
| Ajout au panier | La photo du produit « vole » vers l'icône panier + rebond + compteur qui saute |
| Je cuisine | Les ingrédients tombent dans une marmite animée ; slider de personnes avec bols qui s'ajoutent |
| Paiement réussi | Confettis aux couleurs du drapeau + animation Lottie « Jërëjëf ! » |
| Carte du Sénégal | Régions qui se dessinent au chargement, pulsation des régions livrées, survol en relief |
| Points fidélité | Compteur qui défile, jauge de niveau qui se remplit, pièces qui tombent |
| Chargements | Squelettes aux motifs wax (pas de spinner gris) |
| Listes | Apparition en cascade (stagger 40 ms) |

Durées : 150-250 ms (micro), 400-600 ms (transitions), courbe `cubic-bezier(.2,.8,.2,1)`.
**Toujours** respecter `prefers-reduced-motion` et le mode économie de données.

## 6. Accessibilité (pour les personnes peu ou pas lettrées)

- Chaque action = **pictogramme + couleur + mot**.
- Bouton 🔊 (composant `SpeakButton`) à côté des noms de plats, produits et étapes : lit un audio wolof pré-enregistré, sinon synthèse vocale française.
- Navigation basse avec 5 icônes fixes.
- Les étapes de commande sont numérotées par des grosses pastilles (1 → 2 → 3).
- Confirmation par l'image : « Votre commande » montre les photos des produits.
- Langue FR / Wolof en un tap (drapeau + mot).

## 7. Responsive

| Point de rupture | Mise en page |
|---|---|
| < 480 px | 2 produits par ligne, navigation basse, panier en tiroir plein écran |
| 480-1024 px | 3-4 par ligne |
| 1024-1440 px | Header complet, méga-menu, panier latéral, 4-5 par ligne |
| > 1440 px | Conteneur 1360 px, héros immersif plein écran, 6 par ligne |
