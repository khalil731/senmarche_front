# SEN MARCHÉ — Cahier des charges fonctionnel

> Nom : **Sen Marché** — le marché du Sénégal, dans ta poche. Centralisé dans `src/config/site.ts`.
> Version 1.1 — 9 décembre 2026 — Rédigé pour Ibrahima Khaliloulaye MBALLO

---

## 1. Vision

Une application web (PWA) **100 % sénégalaise** qui remplace le déplacement au marché :
on choisit son plat, l'app liste les aliments, on ajoute au panier, on paie par **Wave** ou **Orange Money**, on est livré.
Accessible à **tout le monde** : personnes instruites ou non, budgets modestes compris.

**Promesse :** « Le marché dans ta poche. Ton plat, tes ingrédients, livrés. »

## 2. Problèmes adressés

| Problème | Réponse Sen Marché |
|---|---|
| Aller au marché prend du temps (trajet, embouteillages, chaleur) | Commande en 2 minutes, livraison à domicile |
| Les sites existants (supermarchés) ciblent surtout les foyers aisés | Petits formats « comme au marché » (tas, sachets, 250 g, 100 FCFA d'ail), prix du marché |
| On ne sait pas toujours quoi acheter pour un plat | Mode « Je cuisine… » : choisir un plat sénégalais → liste d'aliments → panier en 1 clic |
| Beaucoup d'utilisateurs lisent peu ou pas le français | Pictogrammes, photos, audio en wolof, gros boutons, parcours guidé |
| Risque d'impayés à la livraison pour le vendeur | Paiement obligatoire avant préparation (Wave / Orange Money), **pas de paiement à la livraison** |
| Peu de fidélisation dans le commerce informel | Points de fidélité « Teranga » à chaque commande, niveaux, cadeaux et promos ciblées |
| Les vendeuses des marchés et les GIE n'ont pas de vitrine en ligne | **Partenariats** : leurs produits, leur nom et leur histoire sur Sen Marché, paiement de leurs ventes par Wave |
| Trouver le fond de teint adapté aux peaux noires est difficile, on achète souvent la mauvaise teinte | **Conseiller teint** par photo, qui recommande la teinte idéale parmi les fonds de teint vendus sur Sen Marché |

## 3. Univers de l'application (MVP)

### 3.1 Univers « Marché » (alimentaire)
Sous-rubriques :
1. **Fruits & Légumes** — tomates, oignons, carottes, chou, manioc, jaxatu, gombo, piment, citron, mangue, banane, papaye…
2. **Produits du moment** — produits de saison mis en avant (mangues en saison, bissap, pain de singe…)
3. **Produits locaux / Made in Sénégal** — riz local (vallée du fleuve), mil, fonio, arachide, huile, bissap, bouye, ditax, miel de Casamance, jus locaux…
4. **Poissons & Viandes** (selon partenaires) — thiof, yaboy, capitaine, poulet, mouton, bœuf, poisson séché/fumé (guedj, kéthiakh)
5. **Épicerie & condiments** — riz brisé, huile, concentré de tomate, cube, nététou, yeet, poivre, ail, moutarde, vinaigre…
6. **Je cuisine…** (le cœur du produit) — catalogue de plats sénégalais (voir § 4)

Couleur dominante : **vert marché + orange mangue** (voir design system).

### 3.2 Univers « Beauté » (cosmétique & accessoires)
Sous-rubriques : soins visage, soins corps (karité, beurre de cacao, savon noir), cheveux (mèches, perruques, huiles), parfums & encens (thiouraye, wousoulane), maquillage, accessoires (bijoux, pagnes, sacs), hommes (barbe, rasage, parfums).

**Couleur adaptée au genre de l'utilisatrice / l'utilisateur** (demandé à l'inscription) :
- Femme → univers Beauté **rose** (rose bissap + or)
- Homme → univers Beauté **bleu nuit + cuivre**
- Non renseigné / visiteur → thème neutre **sable + or**

> Le genre ne sert qu'à l'habillage visuel et aux recommandations. Il reste modifiable dans le profil.

## 4. Fonctionnalité phare : « Je cuisine… »

1. L'utilisateur choisit un plat (photo + nom FR + nom wolof + audio) : Ceebu jën, Yassa, Mafé, Domoda, Soupou kanja, Caldou, Thiou, Ceebu yapp, Thiéré, Lakh, Ngalakh, Bassi salté, Accara, Fataya, Pastels, Thiakry, Jus de bissap…
2. Il indique le **nombre de personnes** (2, 4, 6, 8, 10+) et éventuellement son **budget** (« J'ai 3 000 FCFA »).
3. L'app génère la **liste des aliments** (quantités ajustées), avec pour chacun le produit disponible au meilleur prix.
4. Les aliments déjà présents à la maison peuvent être décochés (« J'ai déjà le riz »).
5. Bouton **« Tout ajouter au panier »**.
6. Si un aliment manque en stock → l'app propose un **substitut** (ex. thiof indisponible → yaboy ou capitaine).
7. **Conseiller IA** (option) : « Que puis-je cuisiner pour 4 personnes avec 3 000 FCFA ? », « Mon mafé est trop salé ? », conseils de choix des produits.

## 4 bis. Partenariats avec les vendeurs locaux des marchés et les GIE

Sen Marché ne remplace pas le marché : **il le met en ligne**. Les produits viennent en priorité de partenaires locaux.

### Types de partenaires
| Type | Exemples | Ce qu'ils vendent |
|---|---|---|
| **Vendeuses des marchés** | Castors, Tilène, Thiaroye, Kermel, Sandaga, Gueule Tapée, marché central de Pikine… | Fruits, légumes, poisson, épices, condiments |
| **GIE** (groupements d'intérêt économique, souvent de femmes) | GIE de transformation de céréales, de fruits, de produits halieutiques, de cosmétiques naturels | Couscous et arraw de mil, thiakry, jus (bissap, bouye, ditax, gingembre), confitures, poisson séché/fumé, savons, beurre de karité, huiles |
| **Producteurs** | Maraîchers des Niayes, riziculteurs de la vallée du fleuve, apiculteurs de Casamance | Légumes, riz local, miel |
| **Boutiques & distributeurs** | Boutiques de cosmétiques, grossistes | Produits de beauté de marque, épicerie |

### Fonctionnement
1. **Recrutement** : un agent Sen Marché rencontre la vendeuse ou le GIE, explique le modèle, prend les photos et les prix.
2. **Inscription du partenaire** (par l'agent ou l'admin) : nom, type, marché ou siège, responsable, numéro Wave / Orange Money pour les reversements, pour un GIE : numéro d'immatriculation et nombre de membres.
3. **Validation par l'admin** avant toute publication de produits.
4. **Badge visible** sur chaque produit : « Vendeuse du marché Castors », « GIE de femmes — Thiès », « Producteur local ».
5. **Page partenaire** : photo, petite histoire, marché, produits — le client sait à qui il achète (« Ma vendeuse »).
6. **Commandes** : le partenaire reçoit ses commandes par notification et SMS/WhatsApp ; un agent ou un livreur passe collecter (tournée de collecte par marché).
7. **Reversements** : la part du partenaire (prix de vente − commission Sen Marché) est payée par Wave / Orange Money, chaque semaine ou après chaque livraison selon l'accord.
8. **Contrat simple** d'une page (prix, commission, qualité, fraîcheur, délai de préparation), signé ou validé à l'oral et enregistré.

### Accessibilité pour les partenaires
Beaucoup de vendeuses ne liront pas un tableau de bord : elles reçoivent leurs commandes par **SMS / WhatsApp vocal**, et c'est l'agent Sen Marché ou le gestionnaire qui met à jour leurs prix et stocks. L'espace vendeur en ligne est un bonus pour celles qui le souhaitent.

### Avantages proposés aux partenaires
- Nouveaux clients sans quitter leur étal, paiement garanti (jamais d'impayé).
- Commission réduite pour les GIE et les premières vendeuses partenaires (paramétrable).
- Mise en avant « Partenaire du mois », formation photo et hygiène, statistiques de leurs ventes.

## 4 ter. Conseiller teint — « Mon fond de teint idéal »

**Objectif :** aider l'utilisatrice (ou l'utilisateur) à trouver le fond de teint adapté à son teint grâce à une photo, **tout en faisant en sorte que cette recommandation se transforme en achat sur Sen Marché**, et non chez un concurrent.

### Parcours
1. Dans l'univers Beauté : bouton **« Trouve ton fond de teint »** (illustration, audio wolof).
2. Consentement explicite : « Ta photo est analysée sur ton téléphone et n'est pas conservée. »
3. Prise de photo guidée : lumière du jour, sans maquillage, visage de face ; option « tiens une feuille blanche à côté de ton visage » pour corriger la lumière.
4. Analyse : l'app détermine le **profil de teint** (clair → très foncé) et le **sous-ton** (chaud, neutre, froid, olive).
5. Résultat gratuit, affiché tout de suite : le profil général (ex. « Teint foncé, sous-ton chaud ») + les **fonds de teint Sen Marché compatibles** (marque, type, prix).
6. **La teinte exacte n'est révélée qu'après l'achat** : le client achète « Le fond de teint X — teinte choisie pour toi », paie par Wave / OM, et Sen Marché prépare la teinte correspondant à son analyse. La référence précise apparaît sur la confirmation de commande et sur le produit livré.

### Pourquoi c'est équitable pour le client (et ce qui rend l'achat attractif)
- **Garantie « Bonne teinte »** : si la teinte ne convient pas, échange gratuit (produit non ouvert ou testeur) ou avoir. C'est ce qui donne confiance pour payer avant de connaître la référence.
- **Prix identique** à l'achat classique (pas de surcoût pour le conseil).
- Bonus Teranga Points sur le premier fond de teint acheté via le conseiller.
- Format **mini / échantillon** proposé quand la marque en a, pour tester à petit prix.
- Le client peut aussi acheter normalement en choisissant lui-même sa teinte : le conseiller est un service en plus, pas une obligation.

### Ce que l'app ne montre JAMAIS gratuitement
- La référence ou le nom de la teinte exacte (« 530 Warm Ebony », « N7 »…).
- Les codes universels (valeurs de couleur, numéro de nuancier) qui permettraient d'acheter ailleurs.
- Aucune recommandation d'un produit non vendu sur Sen Marché.

### Exigences
- **Peaux noires d'abord** : le système doit être testé et réglé en priorité sur les teints foncés et très foncés, et le catalogue doit proposer des marques qui couvrent ces teintes. Les outils grand public sont souvent moins précis sur les peaux foncées : c'est le point de qualité n° 1.
- **Données sensibles** : une photo de visage est une donnée personnelle (biométrique). Analyse sur l'appareil, photo jamais envoyée au serveur ni stockée ; seules les valeurs de couleur résumées sont conservées, avec consentement, pour l'historique « Mon teint ».
- Avertissement : « Conseil indicatif, la lumière peut influencer le résultat. »
- Fonctionne aussi pour les hommes (fond de teint, correcteur, soins), avec le thème bleu.
- Phase 2 : même principe pour la poudre, le correcteur, le rouge à lèvres et les soins adaptés au type de peau.

## 5. Rôles et droits

| Rôle | Accès |
|---|---|
| **Visiteur** | Parcourir, voir les plats, voir les prix |
| **Client** | Panier, commande, paiement, suivi, points de fidélité, favoris, adresses, historique, avis |
| **Vendeur partenaire** (vendeuse du marché, GIE, producteur, boutique) | Ses produits, ses stocks, ses commandes, ses reversements (validation admin avant publication) |
| **Agent terrain** | Recruter et inscrire des partenaires, mettre à jour leurs prix et stocks, organiser la collecte |
| **Gestionnaire catalogue** | Créer/modifier produits, plats, catégories, promos |
| **Livreur** | Liste de livraisons assignées, itinéraire, confirmation par code |
| **Administrateur** | Tout : utilisateurs, rôles, commandes, paiements, remboursements, zones de livraison, fidélité, statistiques |
| **Super-admin** | Gestion des admins, paramètres sensibles (clés API, frais) |

Seuls les rôles habilités ajoutent des produits.

## 6. Parcours client

### 6.1 Inscription / connexion (le plus simple possible)
- Numéro de téléphone + **code SMS (OTP)** — pas d'email obligatoire, pas de mot de passe à retenir.
- Prénom, **genre** (Femme / Homme / Je préfère ne pas dire), langue préférée (Français / Wolof).
- **Localisation** : demande d'autorisation GPS + sélection sur la **carte du Sénégal** (région → département → quartier). Repère texte libre (« Derrière la mosquée de… »), habituel au Sénégal.
- Option : connexion Google.

### 6.2 Commande
Accueil → univers (Marché / Beauté) → produit ou plat → panier → adresse + créneau → paiement **Wave** ou **Orange Money** → confirmation → suivi en temps réel (Reçue → Payée → En préparation → En route → Livrée) → code de livraison à donner au livreur → avis + points gagnés.

### 6.3 Paiement
- **Wave** (Checkout API, redirection vers l'app Wave / QR code sur ordinateur).
- **Orange Money** (Web Payment / via agrégateur).
- Aucun paiement à la livraison. La commande n'est préparée qu'une fois le paiement **vérifié côté serveur**.
- Remboursement géré par l'admin (rupture de stock, litige).

## 7. Fidélité « Teranga Points »

- **1 point par tranche de 100 FCFA** payés (hors frais de livraison).
- Bonus : 1re commande (+50), avis laissé (+10), parrainage (+100 quand le filleul commande), anniversaire (+cadeau).
- **Niveaux** (sur 12 mois glissants) : Bronze (0) → Argent (2 000 pts) → Or (6 000 pts) → Diamant (15 000 pts).
- Avantages : réductions, livraison offerte, cadeaux, accès anticipé aux promos.
- Conversion : 100 points = 500 FCFA de réduction (paramétrable par l'admin).
- L'admin voit le **classement des clients les plus fidèles** et peut leur envoyer promos / cadeaux ciblés.

## 8. Carte du Sénégal (propre à l'app)

- Carte **SVG maison**, animée, aux couleurs de l'app, avec les **14 régions** : Dakar, Diourbel, Fatick, Kaffrine, Kaolack, Kédougou, Kolda, Louga, Matam, Saint-Louis, Sédhiou, Tambacounda, Thiès, Ziguinchor.
- Survol / tap → nom de la région, statut de livraison (« Disponible », « Bientôt »), délai et frais.
- Zoom région → départements → quartiers desservis.
- Pour l'adresse exacte : épingle sur une carte détaillée (MapLibre + tuiles OpenStreetMap stylisées aux couleurs de l'app).
- Côté admin : carte de chaleur des commandes par région/quartier.

## 9. Accessibilité « pour tout le monde »

1. **Pictogrammes + photos** sur chaque catégorie et action (panier, payer, livrer).
2. **Bouton haut-parleur** 🔊 sur les noms de produits, de plats et les étapes clés : audio pré-enregistré en **wolof** et en français.
3. **Langues** : français + wolof (interface), extensible (pulaar, sérère…).
4. **Gros boutons** (min. 48 px), contraste fort, texte agrandissable.
5. **Prix toujours en FCFA**, chiffres très lisibles.
6. **Parcours en 3 étapes maximum** pour commander.
7. **« Recommander la même chose »** en un tap depuis l'historique.
8. **Aide WhatsApp** visible partout (bouton flottant).
9. **Mode léger** : images compressées, fonctionne en 3G, hors-ligne partiel (PWA).
10. Tests avec de vrais utilisateurs : une mère de famille, une vendeuse, un étudiant, une personne âgée.

## 10. Tableau de bord admin

- **Accueil** : chiffre d'affaires (jour/semaine/mois), commandes, panier moyen, nouveaux clients, taux de paiement réussi.
- **Commandes** : liste filtrable, détail, changement de statut, assignation livreur, remboursement.
- **Produits** : CRUD, photos, prix, unités (kg, tas, sachet, pièce), stock, saisonnalité, mise en avant.
- **Plats** : CRUD, ingrédients et quantités par personne, substituts, audio, photo.
- **Catégories / univers**.
- **Partenaires (vendeuses, GIE, producteurs, boutiques)** : inscription par un agent, validation, type, marché, commission, reversements Wave/OM, ventes par partenaire, tournées de collecte par marché.
- **Conseiller teint** : nuancier des fonds de teint (valeurs de couleur mesurées par teinte), nombre d'analyses, taux de conversion analyse → achat, échanges « Bonne teinte ».
- **Clients** : fiche, historique, points, niveau, blocage.
- **Fidélité** : règles, classement, campagnes (promo ciblée, cadeau).
- **Promotions** : codes promo, ventes flash, bannières.
- **Livraison** : zones, frais, créneaux, livreurs.
- **Paiements** : transactions Wave/OM, rapprochement, échecs.
- **Statistiques** : ventes par univers / catégorie / région (carte), top produits, top plats.
- **Utilisateurs & rôles** (permissions fines).
- **Journal d'activité** (qui a modifié quoi).

## 11. Fonctionnalités complémentaires (inspirées de l'analyse concurrentielle)

- Ventes flash avec compte à rebours (Jumia).
- « Produits du moment » / saisonnalité.
- Recherche instantanée tolérante aux fautes (« tiebou dieune » → Ceebu jën), recherche vocale.
- Favoris, listes de courses récurrentes (« ma liste du mois »).
- Avis et notes produits avec photos.
- Notifications push (PWA) : commande, promo, produit de saison revenu.
- Parrainage.
- Partage de panier / de plat sur WhatsApp.
- Créneaux de livraison (matin, midi, soir).
- Mode « Tabaski / Korité / Ramadan / Magal » : packs spéciaux (moutons hors MVP, packs ndogou, etc.).
- **Garantie fraîcheur** : produit abîmé à la réception → photo dans l'app → remplacement ou avoir.
- **Commande groupée de quartier** : plusieurs voisins regroupent leurs commandes sur un même créneau et partagent les frais de livraison (très utile pour les petits budgets).
- **Points de retrait** dans des boutiques de quartier (livraison moins chère, retrait avec le code).
- **Prix du jour transparents** : badge « Prix du marché ce matin » mis à jour par l'agent.

Toutes les suggestions supplémentaires sont détaillées dans `08_AMELIORATIONS_ET_SUGGESTIONS.md`.

## 12. Hors périmètre du MVP (phase 2)

Application mobile native (la PWA suffit au départ), livraison hors Dakar (affichée « bientôt » sur la carte), marketplace ouverte à tous les vendeurs, abonnement panier hebdomadaire, WhatsApp commerce, paiement par carte, Free Money, programme d'affiliation.

## 13. Exigences non fonctionnelles

| Exigence | Cible |
|---|---|
| Performance | Lighthouse ≥ 90 mobile ; première page < 2,5 s en 4G |
| Responsive | Du téléphone 360 px à l'écran 4K ; tablette ; installation PWA |
| Sécurité | HTTPS, OTP, rôles côté serveur, vérification des paiements côté serveur + signature webhook, limitation de débit, données personnelles conformes à la loi sénégalaise 2008-12 (CDP) |
| Photo du conseiller teint | Analyse sur l'appareil uniquement, aucune photo envoyée ni stockée, consentement explicite, suppression des valeurs de teint sur demande |
| Disponibilité | 99,5 % |
| Animations | Fluides (60 fps), désactivées si « réduire les animations » est activé |
| SEO | Pages produits et plats indexables (rendu serveur) |
