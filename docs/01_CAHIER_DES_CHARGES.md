# SEN MARCHÉ — Cahier des charges fonctionnel

> Nom : **Sen Marché** — le marché du Sénégal, dans ta poche. Centralisé dans `src/config/site.ts`.
> Version 1.2 — 9 décembre 2026 — Rédigé pour Ibrahima Khaliloulaye MBALLO
> Changements v1.2 : inscription en ligne des vendeurs de marché et des GIE (§ 4 bis, voie A), modèle **partenariat** explicite (le client achète à Sen Marché, pas au vendeur), prix de cession + marge.
>
> 🔴 **Révision du 16 décembre 2026** — les réponses de la commanditaire modifient le § 4 bis
> (achat ferme au lieu du dépôt-vente), le § 6.3 et une partie du § 10, et ajoutent trois parcours
> client. **En cas de contradiction, `docs/10_DECISIONS_COMMANDITAIRE.md` prime sur ce document.**

---

## 1. Vision

Une application web (PWA) **100 % sénégalaise** qui remplace le déplacement au marché :
on choisit son plat, l'app liste les aliments, on ajoute au panier, on paie par **Wave** ou **Orange Money**, on est livré.
Accessible à **tout le monde** : personnes instruites ou non, budgets modestes compris.

**Promesse :** « Le marché est avec vous, où que vous soyez. »

## 2. Problèmes adressés

| Problème | Réponse Sen Marché |
|---|---|
| Aller au marché prend du temps (trajet, embouteillages, chaleur) | Commande en 2 minutes, livraison à domicile |
| Les sites existants (supermarchés) ciblent surtout les foyers aisés | Petits formats « comme au marché » (tas, sachets, 250 g, 100 FCFA d'ail), prix du marché |
| On ne sait pas toujours quoi acheter pour un plat | Mode « Je cuisine… » : choisir un plat sénégalais → liste d'aliments → panier en 1 clic |
| Beaucoup d'utilisateurs lisent peu ou pas le français | Pictogrammes, photos, audio en wolof, gros boutons, parcours guidé |
| Risque d'impayés à la livraison pour le vendeur | Paiement obligatoire avant préparation (Wave / Orange Money), **pas de paiement à la livraison** |
| Peu de fidélisation dans le commerce informel | Points de fidélité « Teranga » à chaque commande, niveaux, cadeaux et promos ciblées |
| Les vendeuses des marchés et les GIE n'ont pas de vitrine en ligne | **Partenariats** : elles s'inscrivent elles-mêmes sur le site (ou via un agent), leurs produits, leur nom et leur histoire sont sur Sen Marché, paiement de leurs ventes par Wave |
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

### 3.2 Univers « Cosmétiques et accessoires »
Sous-rubriques : soins visage, soins corps (karité, beurre de cacao, savon noir), cheveux (mèches, perruques, huiles), parfums & encens (thiouraye, wousoulane), maquillage, accessoires (bijoux, pagnes, sacs), hommes (barbe, rasage, parfums).

**Couleur adaptée au genre de l'utilisatrice / l'utilisateur** (demandé à l'inscription) :
- Femme → univers Beauté **rose** (rose bissap + or)
- Homme → univers Beauté **bleu nuit + cuivre**
- Non renseigné / visiteur → thème neutre **sable + or**

> Le genre ne sert qu'à l'habillage visuel et aux recommandations. Il reste modifiable dans le profil.

## 4. Fonctionnalité phare : « Je cuisine… »

1. L'utilisateur choisit un plat (photo + nom écrit en français ou en anglais + audio wolof) : Ceebu jën, Yassa, Mafé, Domoda, Soupou kanja, Caldou, Thiou, Ceebu yapp, Thiéré, Lakh, Ngalakh, Bassi salté, Accara, Fataya, Pastels, Thiakry, Jus de bissap…
2. Il choisit la **quantité à acheter pour chaque produit** et peut préciser son **budget** (« J'ai 3 000 FCFA »).
3. L'app génère la **liste des aliments** (quantités ajustées), avec pour chacun le produit disponible au meilleur prix.
4. Les aliments déjà présents à la maison peuvent être décochés (« J'ai déjà le riz »).
5. Bouton **« Tout ajouter au panier »**.
6. Si un aliment manque en stock → l'app propose un **substitut** (ex. thiof indisponible → yaboy ou capitaine).
7. **Conseiller IA** (option) : « Que puis-je cuisiner pour 4 personnes avec 3 000 FCFA ? », « Mon mafé est trop salé ? », conseils de choix des produits.

## 4 bis. Partenariats avec les vendeurs locaux des marchés et les GIE

> 🔴 **Section révisée le 16 décembre 2026.** La commanditaire a tranché pour un **achat ferme** :
> « on ne reverse plus au partenaire, on achète directement auprès d'eux » (5.1), « on ne recrute pas
> de partenaire » (5.2), les reversements « ne s'appliquent plus » (5.6). Tout ce qui suit sur le
> dépôt-vente, le prix de cession déclaré par le vendeur, l'auto-inscription en ligne et le
> reversement après vente est donc **caduc ou suspendu** — voir § 2 de
> `docs/10_DECISIONS_COMMANDITAIRE.md`. Ce qui reste valable : le client achète à Sen Marché, qui
> encaisse, fixe le prix public, livre et porte le service client ; aucune coordonnée n'est échangée
> entre client et fournisseur ; rien n'est publié sans validation de Sen Marché.

Sen Marché ne remplace pas le marché : **il le met en ligne**. Les produits viennent en priorité de partenaires locaux.

Les vendeurs des marchés et les GIE **peuvent s'inscrire eux-mêmes sur le site** pour vendre leurs produits sur Sen Marché.

### Modèle commercial : partenariat, pas vente directe

C'est la règle qui structure tout le reste : **le client achète à Sen Marché, jamais au partenaire.**
Le partenaire travaille avec Sen Marché pour approvisionner les produits. Sen Marché coordonne la vente, le paiement, la livraison et le service client, puis reverse au partenaire la part convenue. Le client peut consulter l’annuaire des partenaires, mais une fiche produit ne révèle pas quel partenaire fournit l’article.

| | Qui le fait |
|---|---|
| Fiche produit, photos, texte, mise en avant | Partenaire propose → **Sen Marché valide et publie** |
| Prix affiché au client | **Sen Marché** (prix de cession du partenaire + marge Sen Marché) |
| Encaissement du client (Wave / OM) | **Sen Marché uniquement** |
| Livraison et créneaux | **Sen Marché** (collecte chez le partenaire puis livraison) |
| Service client, litiges, remboursements, garantie fraîcheur | **Sen Marché** |
| Argent versé au partenaire | **Sen Marché** par Wave / OM (`Payout`) |

Ce qu'un partenaire **ne fait jamais** :
- vendre ou se faire payer directement par un client (aucun numéro de téléphone de client ne lui est communiqué, et aucun des siens n'est affiché au client) ;
- fixer lui-même le prix affiché, ni publier un produit sans validation ;
- livrer lui-même, ni traiter un litige client ;
- utiliser Sen Marché comme vitrine pour renvoyer le client vers une vente hors plateforme (motif de suspension).

> Conséquence pour le MVP : ce **n'est pas une marketplace ouverte**. L'inscription est libre, mais l'entrée au catalogue reste soumise à la validation de Sen Marché. La marketplace ouverte (publication immédiate, vendeur maître de ses prix) reste hors périmètre — voir § 12.

### Prix : cession + marge

- Le partenaire déclare son **prix de cession** par unité de vente : ce qu'il veut toucher (ex. tas de tomates = 300 FCFA).
- Sen Marché calcule le **prix public** = prix de cession + marge (taux par défaut par partenaire, ajustable par produit) et le valide. Le prix public reste aligné sur le prix du marché : la marge se discute à l'inscription, pas sur le dos du client.
- Reversement = **prix de cession × quantité livrée**, quel que soit le prix public du jour. Le partenaire sait donc toujours d'avance ce qu'il va toucher.
- Pour le frais, le prix de cession du jour est mis à jour par le partenaire (ou par l'agent) ; un changement de prix est soumis à validation avant de passer au client.

### Types de partenaires
| Type | Exemples | Ce qu'ils vendent |
|---|---|---|
| **Vendeuses des marchés** | Castors, Tilène, Thiaroye, Kermel, Sandaga, Gueule Tapée, marché central de Pikine… | Fruits, légumes, poisson, épices, condiments |
| **GIE** (groupements d'intérêt économique, souvent de femmes) | GIE de transformation de céréales, de fruits, de produits halieutiques, de cosmétiques naturels | Couscous et arraw de mil, thiakry, jus (bissap, bouye, ditax, gingembre), confitures, poisson séché/fumé, savons, beurre de karité, huiles |
| **Producteurs** | Maraîchers des Niayes, riziculteurs de la vallée du fleuve, apiculteurs de Casamance | Légumes, riz local, miel |
| **Boutiques & distributeurs** | Boutiques de cosmétiques, grossistes | Produits de beauté de marque, épicerie |

### Deux façons de devenir partenaire

**Voie A — inscription en ligne par le vendeur lui-même** (nouveau) : page publique **« Devenir partenaire »**.
1. Le vendeur ou le GIE crée un compte avec son **numéro de téléphone + code SMS** (même OTP que les clients).
2. Formulaire guidé, court, écrit en français ou en anglais, avec audio wolof 🔊 et photos à chaque étape : type (vendeuse de marché / GIE / producteur / boutique), nom, marché ou siège, région, responsable, numéro Wave ou Orange Money pour les reversements, et pour un GIE son immatriculation et son nombre de membres.
3. Acceptation du **contrat partenaire** d'une page, résumé à l'écran et lu en audio (prix de cession, marge, qualité, fraîcheur, délai de préparation, pas de vente directe au client). L'acceptation est horodatée.
4. Le dossier passe **en attente de validation**. Sen Marché (agent ou admin) appelle, vérifie, visite l'étal si besoin, puis valide, demande un complément ou refuse avec un motif.
5. Une fois validé, le partenaire **propose ses produits** depuis son espace : photo, nom, unité de vente, prix de cession, stock. Chaque fiche part « en attente » et n'est visible des clients **qu'après validation**.

**Voie B — recrutement par un agent terrain** (déjà prévu, reste indispensable) : l'agent rencontre la vendeuse, explique le modèle, prend les photos et les prix, et remplit la fiche à sa place depuis son téléphone. Le partenaire **peut ne pas avoir de compte du tout**.

Les deux voies aboutissent au même dossier partenaire ; on garde seulement la trace de son origine (`source`) et de son statut (brouillon → en attente → validé / refusé / suspendu).

### Fonctionnement une fois le partenaire validé
1. **Annuaire des partenaires** : le client peut voir les vendeuses, GIE, producteurs et boutiques qui travaillent avec Sen Marché.
2. **Profil partenaire** : photo, activité, marché et petite histoire ; aucune fiche produit n’est rattachée publiquement à un partenaire.
3. **Commandes** : le partenaire reçoit ses commandes par notification et SMS/WhatsApp (et dans son espace s'il en a un) ; un agent ou un livreur passe collecter (tournée de collecte par marché).
4. **Reversements** : la part du partenaire (prix de cession × quantité livrée) est payée par Wave / Orange Money, chaque semaine ou après chaque livraison selon l'accord.
5. **Contrat** d'une page accepté en ligne (voie A) ou signé / validé à l'oral et enregistré (voie B).
6. **Suspension** possible à tout moment par l'admin, avec motif : qualité, ruptures répétées, tentative de vente directe. Les produits sont alors dépubliés.

### Accessibilité pour les partenaires
L'inscription en ligne doit être utilisable par une vendeuse qui lit peu : **une question par écran**, gros boutons, pictogrammes, audio wolof, photo prise directement avec le téléphone, aucun champ obligatoire inutile (pas d'email, pas de mot de passe), reprise possible plus tard (brouillon enregistré).
Elle reste **facultative** : beaucoup de vendeuses ne liront pas un tableau de bord. Elles reçoivent leurs commandes par **SMS / WhatsApp vocal**, et c'est l'agent Sen Marché ou le gestionnaire qui met à jour leurs prix et stocks. L'espace vendeur en ligne est un bonus pour celles qui le souhaitent, pas une condition pour vendre.

### Avantages proposés aux partenaires
- Nouveaux clients sans quitter leur étal, paiement garanti (jamais d'impayé), **prix de cession connu d'avance**.
- Inscription libre depuis un téléphone, sans se déplacer et sans frais d'entrée.
- Marge réduite pour les GIE et les premières vendeuses partenaires (paramétrable).
- Mise en avant « Partenaire du mois », formation photo et hygiène, statistiques de leurs ventes.
- Pas de gestion de livraison, d'encaissement ni de litige : c'est Sen Marché qui s'en charge.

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
| **Vendeur partenaire** (vendeuse du marché, GIE, producteur, boutique) | S'inscrire seul en ligne ; **proposer** des produits (photo, unité, prix de cession, stock), suivre ses commandes à préparer et ses reversements. Rien n'est publié sans validation. Aucun accès aux coordonnées des clients, aux paiements ni aux prix publics des autres partenaires |
| **Agent terrain** | Recruter et inscrire des partenaires, instruire les demandes d'inscription en ligne (appel, visite), mettre à jour leurs prix de cession et stocks, organiser la collecte |
| **Gestionnaire catalogue** | Créer/modifier produits, plats, catégories, promos |
| **Livreur** | Liste de livraisons assignées, itinéraire, confirmation par code |
| **Administrateur** | Tout : utilisateurs, rôles, commandes, paiements, remboursements, zones de livraison, fidélité, statistiques |
| **Super-admin** | Gestion des admins, paramètres sensibles (clés API, frais) |

Seuls les rôles habilités ajoutent des produits.

## 6. Parcours client

### 6.1 Inscription / connexion (le plus simple possible)
- Numéro de téléphone + **code SMS (OTP)** — pas d'email obligatoire, pas de mot de passe à retenir.
- Prénom, **genre** (Femme / Homme / Je préfère ne pas dire), langue écrite préférée (Français / Anglais). Les audios restent en wolof.
- **Localisation** : demande d'autorisation GPS + sélection sur la **carte du Sénégal** (région → département → quartier). Repère texte libre (« Derrière la mosquée de… »), habituel au Sénégal.
- Option : connexion Google.

### 6.2 Commande
Accueil → univers (Marché / Beauté) → produit ou plat → panier → adresse + créneau → paiement **Wave** ou **Orange Money** → confirmation → suivi en temps réel (Reçue → Payée → En préparation → En route → Livrée) → code de livraison à donner au livreur → avis + points gagnés.

### 6.3 Parcours partenaire (vendeuse de marché, GIE)
> ⏸️ **Parcours suspendu** (décisions 5.1, 5.2, 5.6) : plus d'auto-inscription ni de reversement. Le
> fournisseur est enregistré par l'admin ou l'agent, et payé à l'achat. Voir le document 10.

« Devenir partenaire » (lien en pied de page et dans le compte) → téléphone + code SMS → type de partenaire → nom et marché/siège → numéro Wave ou OM pour les reversements → contrat accepté → **demande envoyée** → appel de Sen Marché → validé → ajout de ses produits (photo, unité, prix de cession, stock) → validation par Sen Marché → produits en ligne → commandes reçues par SMS → collecte → reversement Wave.

### 6.4 Paiement
- **Wave** (Checkout API, redirection vers l'app Wave / QR code sur ordinateur).
- **Orange Money** (Web Payment / via agrégateur).
- Aucun paiement à la livraison. La commande n'est préparée qu'une fois le paiement **vérifié côté serveur**.
- Remboursement géré par l'admin (rupture de stock, litige).

## 7. Fidélité « Teranga Points »

> 🚧 **Barème non confirmé** (question 6.1 du cadrage, sans réponse) : les valeurs ci-dessous sont
> celles de `src/config/site.ts` et restent des propositions. La tâche 3.7 ne s'écrit pas avant la
> confirmation — en particulier sur les points retirés en cas de remboursement et sur l'expiration.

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
2. **Bouton haut-parleur** 🔊 sur les noms de produits, de plats et les étapes clés : audio pré-enregistré en **wolof**.
3. **Langues écrites** : français + anglais. Les noms audio et enregistrements vocaux restent en wolof.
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
- **Partenaires (vendeuses, GIE, producteurs, boutiques)** : **file des demandes d'inscription en ligne** à instruire (valider / demander un complément / refuser avec motif), inscription par un agent, type, marché, marge, reversements Wave/OM, ventes par partenaire, tournées de collecte par marché, suspension.
- **Produits proposés par les partenaires** : file de modération (photo, unité, prix de cession), fixation du prix public, publication ou refus motivé.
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

Application mobile native (la PWA suffit au départ), livraison hors Dakar (affichée « bientôt » sur la carte), abonnement panier hebdomadaire, WhatsApp commerce, paiement par carte, Free Money, programme d'affiliation.

**Marketplace ouverte** : hors périmètre. L'inscription des vendeurs est bien dans le MVP (§ 4 bis, voie A), mais la publication reste validée par Sen Marché, le prix public reste fixé par Sen Marché et la vente reste une vente Sen Marché. Un vrai modèle marketplace (publication immédiate, vendeur maître de son prix, facturation au nom du vendeur, note publique par vendeur) demande un autre cadre juridique et fiscal : phase 2 au plus tôt.

## 13. Exigences non fonctionnelles

| Exigence | Cible |
|---|---|
| Performance | Lighthouse ≥ 90 mobile ; première page < 2,5 s en 4G |
| Responsive | Du téléphone 360 px à l'écran 4K ; tablette ; installation PWA |
| Sécurité | HTTPS, OTP, rôles côté serveur, vérification des paiements côté serveur + signature webhook, limitation de débit, données personnelles conformes à la loi sénégalaise 2008-12 (CDP) |
| Cloisonnement des partenaires | Un partenaire connecté ne voit **que** ses produits, ses `PartnerOrder` et ses reversements : filtrage par `partnerId` côté serveur dans chaque requête. Jamais le nom, le téléphone ni l'adresse d'un client, jamais les données d'un autre partenaire |
| Photo du conseiller teint | Analyse sur l'appareil uniquement, aucune photo envoyée ni stockée, consentement explicite, suppression des valeurs de teint sur demande |
| Disponibilité | 99,5 % |
| Animations | Fluides (60 fps), désactivées si « réduire les animations » est activé |
| SEO | Pages produits et plats indexables (rendu serveur) |
