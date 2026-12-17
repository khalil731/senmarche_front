# SEN MARCHÉ — Décisions de la commanditaire et recadrage

> Source : `docs/Sen-Marche_Questions-commanditaire.docx`, réponses reçues le **16 décembre 2026**.
> Ce document est la référence : le `.docx` est un document de travail, pas une spécification.
> Là où une réponse contredit `01_CAHIER_DES_CHARGES.md`, **c'est la réponse qui prime**, et la
> section du cahier des charges porte un renvoi ici.

---

## 1. Décisions actées

| # | Sujet | Décision | État du code |
|---|---|---|---|
| 1.1 | Périmètre de la bêta | **Dakar uniquement**. Les autres régions affichent « Bientôt disponible » | ✅ conforme : `Region.availability` (Dakar `AVAILABLE`, Thiès / Diourbel / Saint-Louis `SOON`, le reste `LATER`) |
| 1.2 | Minimum de commande | **Aucun minimum** | ✅ fait le 16 déc. : `DeliveryZone.minOrder` par défaut à 0 + migration `20261216210000_sans_minimum_commande` |
| 1.3 | Catalogue | Les produits sont renseignés **selon les disponibilités** | ⚠️ implique un catalogue mouvant : la saisie (tâche 4.8) devient une activité continue, pas un lot unique |
| 2.1 | Qui alimente le catalogue | **L'admin et les agents** | ✅ conforme aux rôles `ADMIN` / `GESTIONNAIRE` / `AGENT` |
| 2.2 | Unités de vente | **Pesage à la préparation** de la commande | ❌ non traité — voir § 3 |
| 2.4 | Produit indisponible | **« Non catégorique »** : aucun remplacement sans l'accord du client | ❌ parcours à construire — voir § 4 |
| 2.5 | Produits Beauté | **Selon les disponibilités** | — |
| 3.1 | Compte marchand | **Porté par l'admin** (Sen Marché) | ✅ clés serveur uniquement, jamais de `NEXT_PUBLIC_*` |
| 3.2 | Déclenchement de la préparation | **« Paiement confirmé » puis commande traitée** | ✅ conforme : `PAYEE` écrit après vérification serveur (webhook signé + relecture du statut) |
| 3.3 | Remboursement | **Montant payé, sur le moyen de paiement d'origine** | ✅ publié le 16 déc. : page `/remboursement` (FR/EN) |
| 3.4 | Annulation client | **10 minutes** après la commande | ❌ à construire — voir § 4 |
| 3.5 | Service client | **Via l'application ou WhatsApp** | ✅ bouton WhatsApp flottant + page d'aide ; horaires et délai de réponse non fixés |
| 3.6 | Réclamation | **Photos sous 30 minutes** après la livraison | ❌ à construire — voir § 4 |
| 4.2 | Organisation des livraisons | **Pas de tournées** : la livraison se fait au fil de l'eau | ⚠️ supprime la « tournée de collecte » de la tâche 3.13 ; les créneaux du panier restent à arbitrer |
| 4.4 | Précision d'adresse | **Adresse et repère** | ✅ conforme : `Address.district` + `Address.landmark`, épingle GPS facultative |
| 5.1 | Modèle commercial | **« On ne reverse plus au partenaire, on achète directement auprès d'eux »** | 🔴 changement de modèle — voir § 2 |
| 5.2 | Recrutement de partenaires | **« On ne recrute pas de partenaire »** | 🔴 voir § 2 |
| 5.3 | Sélection d'un fournisseur | Le fournisseur **renseigne ses informations, puis visite** sur place | 🔴 voir § 2 |
| 5.6 | Reversements | **« Ne s'applique plus »** | 🔴 voir § 2 |

Légende : ✅ le code est conforme · ⚠️ conséquence à traiter · ❌ fonctionnalité à écrire · 🔴 décision structurante.

---

## 2. Le changement de modèle : achat ferme, plus dépôt-vente

### Ce qui change

Le cahier des charges (§ 4 bis) décrit un **dépôt-vente** : le partenaire déclare un prix de cession,
Sen Marché fixe le prix public, encaisse, livre, puis **reverse** au partenaire sa part, calculée sur
`OrderItem.unitCostPrice` figé à la commande.

Les réponses 5.1, 5.2 et 5.6 décrivent autre chose : Sen Marché **achète les produits** aux vendeurs,
les paie à l'achat, et les revend pour son propre compte. Il n'y a plus de reversement après vente,
plus de part à calculer par commande, et plus de recrutement de partenaires au sens du § 4 bis.

### Ce que cela invalide

| Élément | Sort |
|---|---|
| `Payout`, `PartnerOrder.partnerAmount`, reversements | sans objet : l'argent est payé à l'achat, pas après la vente |
| Prix de cession déclaré par le partenaire (`Product.costPrice` écrit par lui) | devient un **prix d'achat** saisi par l'admin ou l'agent |
| Auto-inscription en ligne des vendeuses et GIE (tâches 3.15, 3.16) | sans objet si personne n'est recruté |
| Espace `/vendeur` et modération des produits proposés (3.17, 3.18) | sans objet : plus de partenaire connecté qui propose |
| Annuaire public des partenaires et page « Devenir partenaire » (1.10, 1.11, **déjà livrées**) | à retirer ou à requalifier en « nos fournisseurs » |
| Notifications de commande aux partenaires + tournée de collecte (3.13) | sans objet (voir aussi réponse 4.2 : pas de tournées) |

### Ce qui reste utile tel quel

Le modèle de données n'est **pas** à jeter : un achat ferme a besoin des mêmes objets, avec un autre
sens. `Partner` devient un **fournisseur** (identité, marché, fiabilité, visite de contrôle),
`Product.costPrice` son **prix d'achat**, et `OrderItem.unitCostPrice` reste la marge figée à la vente
— c'est elle qui permet de savoir ce que Sen Marché a réellement gagné sur une commande. Rien de ce
qui protège le client ou le fournisseur ne change : aucune coordonnée de l'un n'est montrée à l'autre.

### Ce qu'il faut décider avant d'écrire la moindre ligne

1. **Qui paie le fournisseur, quand, et par quel moyen ?** Un achat ferme se paie à la collecte : en
   espèces, par Wave, à la semaine ? Rien dans les réponses ne le dit.
2. **Qui porte le stock et la perte ?** En achat ferme, un produit frais invendu est une perte pour
   Sen Marché, et non plus pour le vendeur. Cela change le dimensionnement du catalogue frais.
3. **Que deviennent les pages publiques déjà en ligne** (annuaire, « Devenir partenaire ») ? Les
   retirer, ou les transformer en « Nos fournisseurs » et « Vendre à Sen Marché » ?
4. **Garde-t-on un espace fournisseur en lecture seule** (ses produits achetés, ses paiements), ou
   l'agent est-il le seul point de contact ?

> Tant que ces quatre points ne sont pas tranchés, les tâches 3.12 et 3.15 → 3.18 sont **suspendues**,
> pas supprimées : le code existant reste en place, inchangé et inoffensif (il ne s'active que si un
> `Partner` est créé). Rien n'est à détruire avant la décision.

---

## 3. Le point le plus structurant : le pesage après paiement

Réponse 2.2 : « lors de la préparation de la commande, des pesages seront faits ».

Aujourd'hui, le montant est **encaissé avant la préparation** : les prix sont figés à la commande
(`OrderItem.unitPrice`), le total est payé par Wave ou Orange Money, puis la commande part en
préparation. Un pesage postérieur crée un écart entre le montant payé et le montant réel.

Trois issues possibles, et la question 3.7 — « comment les frais et le total sont-ils présentés si le
poids final varie ? » — est restée **sans réponse** :

1. **Prix à l'unité de vente, sans régularisation** (un tas est un tas, une botte est une botte) : le
   pesage ne sert qu'au contrôle qualité interne. C'est le plus simple, et c'est ce que le code fait
   déjà. Il faut alors que les unités affichées soient honnêtes (« tas d'environ 500 g »).
2. **Régularisation à la baisse uniquement** : si le poids réel est inférieur, Sen Marché rembourse la
   différence ; s'il est supérieur, rien n'est réclamé. Cohérent avec la réponse 3.3, demande un
   remboursement partiel automatique.
3. **Accord du client avant tout supplément** : conforme à la proposition 3.7, mais suppose de joindre
   le client pendant la préparation, pour chaque écart.

**Recommandation : l'option 1 pour la bêta**, avec un poids indicatif affiché sur chaque unité. Les
options 2 et 3 ajoutent un remboursement partiel et une attente client au milieu du parcours de
livraison — c'est un sprint entier, pas un réglage.

---

## 4. Fonctionnalités créées par les réponses

Ces trois parcours n'existaient dans aucun sprint, et découlent directement des décisions :

| Tâche | Objet | Pourquoi | Prio |
|---|---|---|---|
| **A** | Annulation par le client dans les 10 minutes suivant le paiement, avec remboursement intégral sur le moyen d'origine | réponse 3.4 | M |
| **B** | Accord du client sur un remplacement : le préparateur propose, le client accepte ou refuse, remboursement de la différence ou retrait de la ligne | réponse 2.4 | M |
| **C** | Réclamation avec photos dans les 30 minutes après la livraison, avec suivi du traitement | réponse 3.6 | M |

Ce que chacune suppose, côté technique :

- **A** : une transition `PAYEE → ANNULEE` ouverte au client, aujourd'hui interdite par
  `transitions.ts` (qui exige un paiement remboursé avant d'annuler), plus un remboursement provoqué
  depuis le serveur. Le modèle `Payment` a déjà le statut `REMBOURSE`, mais aucun appel d'API de
  remboursement n'est écrit : ni Wave, ni PayDunya. **C'est le vrai chantier**, et il est partagé avec
  les trois tâches.
- **B** : une commande « en attente de décision client », un canal de notification (SMS ou WhatsApp)
  et un délai au-delà duquel la ligne est retirée et remboursée.
- **C** : un objet « réclamation » (photos, motif, état), un horodatage opposable de la livraison, et
  une décision de gestionnaire (remplacement ou remboursement).

---

## 5. Questions encore ouvertes, par échéance

### Bloquantes pour le sprint 3 (ouverture le 24 décembre)

- **6.1 — barème Teranga Points** : 1 point par 100 FCFA, 100 points = 500 FCFA, niveaux, points
  retirés en cas de remboursement ? Sans réponse, la tâche 3.7 ne peut pas être écrite. Les valeurs
  par défaut sont dans `src/config/site.ts`, à confirmer ou à remplacer.
- **5.5 / 5.6 révisées** — prix d'achat, marge, qui paie le fournisseur et quand (voir § 2).
- **3.7** — présentation du total en cas d'écart de poids (voir § 3).

### Bloquantes pour le sprint 4 et le lancement

- **Tout le § 7 (conseiller teint)** est sans réponse : inclusion dans la v1, teinte révélée après
  achat, garantie « Bonne teinte », marques et testeurs, données conservées, validation CDP. C'est une
  tâche *Must* de 3 points (4.11) **et** la page légale « garantie Bonne teinte » de la tâche 1.9 :
  les deux attendent. Si la réponse n'arrive pas avant le 31 décembre, le conseiller teint sort de la
  bêta — c'est la seule issue tenable.
- **1.4 — langues** : l'interface est en français et en anglais ; l'audio wolof reste prévu
  (tâche 4.1) mais **personne n'est désigné pour relire et valider le wolof**. Les 101 synonymes de
  recherche et les futurs enregistrements attendent cette validation.
- **7.6 / CDP** : qui valide les textes de consentement et la formalité auprès de la Commission de
  protection des données personnelles.
- **4.1 / 4.5** : effectifs de préparation et de livraison, garantie fraîcheur — réponses « en
  attente ».
- **8.1** : le thème Beauté doit-il vraiment dépendre du genre déclaré ? La règle n° 6 de `CLAUDE.md`
  l'impose aujourd'hui (`data-gender`), alors que rien n'oblige à demander le genre pour choisir une
  couleur.
- **8.2** : informations obligatoires pour commander, et utilité de la connexion Google au lancement.

### Réponses à reposer

- **4.3** — la question portait sur la **remise de la commande au client** (code, appel, photo) ; la
  réponse parle de remise commerciale et de points de fidélité. Le code de livraison à 4 chiffres est
  déjà en place : confirmer qu'on le garde, et décider quoi faire si le client est absent.
- **3.6** — « photos sous un délai de 3à minutes » est lu comme **30 minutes** dans la page
  `/remboursement`. À confirmer.

---

## 6. Ce que personne ne doit inventer

Les points suivants engagent juridiquement ou financièrement Sen Marché. Tant qu'ils ne sont pas
tranchés par la commanditaire, **aucun texte public ne les affirme**, et aucune valeur par défaut ne
tient lieu de décision :

- les délais de remboursement en jours ;
- les termes de la garantie « Bonne teinte » et de la garantie fraîcheur ;
- le barème de fidélité et l'expiration des points ;
- ce qu'un fournisseur signe, et ce qu'il touche ;
- les horaires et le délai de réponse annoncés au service client.

La page `/remboursement` publiée le 16 décembre suit cette règle : elle décrit les décisions prises
(10 minutes, moyen d'origine, 30 minutes avec photo, pas de remplacement sans accord) et ne promet
aucun délai qui n'a pas été fixé.

---

## 7. Contrainte découverte à l'implémentation : Wave ne rembourse qu'en totalité

*Ajouté le 17 décembre 2026, en écrivant la tâche 3.22.*

La documentation de Wave Checkout a été lue avant d'écrire le code. Son point d'entrée de
remboursement, `POST /v1/checkout/sessions/:id/refund`, **ne prend aucun paramètre** : il rembourse
la session entière, et il est idempotent (un second appel ne crée pas de seconde transaction).
**Il n'existe pas de remboursement partiel sur Wave.** PayDunya n'a pas d'API de remboursement du
tout : l'argent repart par l'**API de déboursement** (`/api/v2/disburse/*`), qui envoie un montant
libre vers un numéro Orange Money — donc un partiel y est possible.

Trois conséquences, déjà appliquées dans le code :

1. **Un remplacement moins cher n'est pas proposable sur une commande Wave** (tâche 3.20) : la
   différence serait un trop-perçu impossible à rendre automatiquement. Le formulaire du
   préparateur l'interdit et l'explique. Reste proposable : le remplacement **à prix égal**.
2. **Une réclamation acceptée ne se solde pas en un clic** (tâche 3.21) : le gestionnaire écrit sa
   décision, et un remboursement éventuel passe par l'action de remboursement, qui sait ce que le
   prestataire autorise. Sur Wave, le choix est binaire — rendre toute la commande, ou rien
   automatiquement.
3. **Le pesage après paiement** (§ 3 de ce document) bute sur la même limite : un écart de poids
   payé en Wave ne peut pas être remboursé au gramme près. À trancher avec la commanditaire :
   soit un geste en Teranga Points, soit l'intégration de l'API Payout de Wave (non faite), soit
   un arrondi systématiquement en faveur du client **avant** le paiement.

Rien de tout cela n'est écrit dans une page publique : aucune promesse de remboursement partiel
n'est faite au client.

---

## 8. Où vivent les photos du catalogue

*Tranché le 17 décembre 2026, après la mise en place de l'envoi de photos.*

**Les photos restent dans la base de données** (table `MediaAsset`), servies par `/api/media/<id>`.
Pas de compte Cloudinary, pas de bucket, pas de clé de plus à garder. C'est un choix, pas un
pis-aller : il n'y a rien à ouvrir ni à payer, rien à configurer en préprod, et la sauvegarde de la
base emporte les photos avec elle.

Ce que ce choix suppose, et qui est vrai pour une bêta à Dakar :

- les photos sont réduites à 1600 px **dans le navigateur** avant l'envoi, donc on stocke des
  fichiers de 200 à 400 Ko, pas des photos brutes de téléphone ;
- quelques centaines de fiches produits font quelques centaines de méga-octets : une base
  Postgres n'en souffre pas, et le cache d'un an sur `/api/media` fait que l'image n'est lue
  qu'une fois par visiteur ;
- les images orphelines (envoyées puis retirées d'un formulaire abandonné) sont effacées par une
  tâche planifiée, sinon la table grossirait sans fin.

**À quoi surveiller le moment d'en changer** : la taille de la base de données. Au-delà de
quelques giga-octets d'images, ou le jour où les sauvegardes deviennent lourdes à restaurer, il
faudra un hébergeur d'images. Ce jour-là, un seul fichier est à modifier —
`src/features/media/image.ts`, qui fabrique l'adresse d'une image — et les fiches produits ne
bougent pas : elles stockent une adresse, pas un fichier.

**Ne pas réintroduire Cloudinary sans raison écrite ici.**
