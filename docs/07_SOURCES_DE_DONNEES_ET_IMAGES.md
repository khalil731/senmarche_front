# SEN MARCHÉ — Sources de données & images à fournir

## 1. Sources de données

| Donnée | Source | Format | Statut |
|---|---|---|---|
| Plats sénégalais + ingrédients + quantités | `data/plats.json` (fourni, 15 plats) | JSON | **À valider par une cuisinière sénégalaise** (quantités, variantes familiales) |
| Recettes à base de produits locaux | Livret du ministère de la Santé (informationsanitaire.sec.gouv.sn) | PDF | Référence |
| Produits du marché, unités, saisonnalité | `data/produits-marche.json` (fourni, ~60 produits) | JSON | Prix = **fourchettes indicatives à remplacer** par les relevés des vendeurs partenaires |
| Noms wolof des produits | Fichiers fournis | JSON | **À faire relire** par un locuteur (orthographe officielle wolof vs orthographe courante) |
| Régions, capitales, zones de livraison | `data/regions-senegal.json` (fourni) | JSON | OK |
| Tracés des régions/départements | OCHA — HDX « Senegal - Subnational Administrative Boundaries » (COD-AB) ou GADM | GeoJSON / SHP → SVG | À télécharger et simplifier (mapshaper) |
| Quartiers de Dakar desservis | À définir avec les livreurs | Liste | À faire |
| Produits cosmétiques | Fournisseurs / boutiques partenaires | Saisie admin | À collecter |
| Prix du jour | Vendeuses partenaires (WhatsApp → saisie gestionnaire) | Saisie admin (édition en masse) | En continu |
| Partenaires (vendeuses, GIE, producteurs) | Fiches remplies par l'agent terrain — modèle `data/partenaires-exemple.json` | Saisie admin | À faire dès le sprint 1 |
| Annuaire de GIE | Chambres de commerce, services régionaux du commerce, réseaux de femmes transformatrices, foires (ex. foire des fournisseurs locaux) | Contacts | À prospecter |
| Nuancier fonds de teint | Mesures maison de chaque teinte vendue (L*a*b*) — voir `04_ARCHITECTURE_TECHNIQUE.md` § 10 | Saisie admin | À faire en sprint 3 |

## 2. Images à fournir (ou à faire produire)

Format : JPG/PNG haute qualité, **fond uni clair** pour les produits (idéalement toujours le même fond), 1500 × 1500 px minimum. Lumière naturelle. Pas de logo de marque visible sauf produit de marque vendu.

### 2.1 Identité
- [ ] Logo (si existant) — sinon je propose des pistes en SVG
- [ ] 2-3 photos « héros » : un étal de marché coloré (tomates, piments, oignons), une vendeuse souriante (avec son accord écrit), un bol de ceebu jën vu de dessus
- [ ] 1 photo héros Beauté femme (produits karité, savon, encens, bijoux mis en scène)
- [ ] 1 photo héros Beauté homme (parfum, soins barbe, accessoires)

### 2.2 Plats (15) — vue de dessus, servis dans un bol ou un plat traditionnel
Ceebu jën · Ceebu yapp · Yassa poulet · Yassa poisson · Mafé · Domoda · Soupou kanja · Caldou · Thiou · Thiéré · Lakh · Ngalakh · Bassi salté · Accara · Thiakry
(+ Fataya, Pastels, Jus de bissap, Jus de bouye en bonus)

### 2.3 Produits du marché (~60) — un produit par photo
Voir la liste complète dans `data/produits-marche.json` (champ `image` = nom de fichier attendu).
Prioritaires (les plus utilisés dans les plats) : riz brisé, tomate, oignon, concentré de tomate, huile, chou, carotte, manioc, navet, aubergine, jaxatu, gombo, patate douce, piment, citron, ail, poivre, persil, thiof, yaboy, poulet, viande de bœuf, mouton, guedj, kéthiakh, yeet, nététou, pâte d'arachide, moutarde, cube, mil (arraw/thiéré), lait caillé, bissap.

### 2.4 Cosmétiques — selon les produits réellement vendus

### 2.4 bis Conseiller teint
- [ ] Un **testeur de chaque teinte** de fond de teint vendue (pour mesurer le nuancier)
- [ ] Une charte de couleur ou, à défaut, des cartes blanches mates identiques
- [ ] 3-4 illustrations (ou photos avec accord) de femmes et d'hommes aux teints variés, surtout foncés, pour l'écran « Trouve ton fond de teint »
- [ ] 10-15 volontaires de teints variés pour les tests

### 2.4 ter Partenaires
- [ ] Photo de chaque vendeuse partenaire à son étal et de chaque GIE (avec accord écrit)
- [ ] Logo ou photo du produit phare de chaque GIE

### 2.5 Audio wolof (~150 enregistrements courts)
Fichiers MP3 ou M4A, voix claire, sans bruit de fond : noms des 15 plats, noms des 60 produits, 20 phrases d'interface (« Ajouter au panier », « Payer avec Wave », « Votre commande est en route », « Combien de personnes ? »…). Je fournirai le script complet à lire.

### 2.6 Droits
- Accord écrit des personnes photographiées.
- Pas d'images récupérées sur Google sans licence. Alternatives gratuites en attendant : photos maison, ou banques d'images libres de droits ; placeholders illustrés générés par l'app.
