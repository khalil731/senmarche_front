# SEN MARCHÉ — Feuille de route (1 mois)

> Démarrage : mardi 8 décembre 2026 — Lancement bêta : jeudi 7 janvier 2027
> Méthode : Scrum allégé, sprints d'une semaine, démo chaque fin de sprint à la commanditaire.

---

## 1. Où on va

Un MVP **en ligne, payant, utilisable** sur Dakar en 1 mois :
univers Marché + univers Beauté, « Je cuisine… » avec 15 plats, **partenaires locaux (vendeuses des marchés et GIE), qui peuvent s'inscrire eux-mêmes sur le site**, **conseiller teint (version 1)**, paiement Wave + Orange Money, fidélité, carte du Sénégal, dashboard admin, PWA installable.

> **Modèle à garder en tête partout** (révisé le 16 décembre 2026) : Sen Marché **achète** les
> produits aux vendeurs locaux et les revend pour son compte — il référence, fixe le prix public,
> encaisse, livre et assure le service client. Plus de reversement après vente ni d'auto-inscription
> des vendeuses : décisions 5.1, 5.2 et 5.6, détaillées dans `10_DECISIONS_COMMANDITAIRE.md`. Ce
> n'est toujours pas une marketplace ouverte.
>
> Les points 7 et 7 bis du chemin critique ci-dessous (recrutement de partenaires, contrat
> dépôt-vente) sont **suspendus** jusqu'à l'arbitrage des modalités d'achat.

## 2. Vue d'ensemble

| Phase | Dates | Objectif | Livrable démontrable |
|---|---|---|---|
| **Sprint 0 — Fondations** | 8 → 9 déc. | Cadrage, comptes marchands, maquettes clés, socle technique | Repo, base de données, design system, déploiement « Hello Sen Marché » |
| **Sprint 1 — Catalogue & identité** | 10 → 16 déc. | Vitrine magnifique : accueil animé, univers, produits, plats, recherche | Site navigable (sans achat) sur téléphone et ordinateur |
| **Sprint 2 — Compte, panier, paiement** | 17 → 23 déc. | Inscription OTP, genre/thème, adresse + carte, panier, Wave + OM | Première vraie commande payée en sandbox |
| **Sprint 3 — Admin, remboursements & fidélité** | 24 → 30 déc. | Dashboard admin, rôles, commandes, livreurs, **remboursement réel, annulation à 10 min, accord de remplacement, réclamation avec photo**, points Teranga (barème à confirmer) | Admin gère tout le cycle d'une commande ; un client annule et est remboursé, un autre réclame avec photo |
| **Sprint 4 — Finitions & lancement** | 31 déc. → 6 janv. | Conseiller teint v1, accessibilité (audio wolof), PWA, perf, tests terrain, contenu final, passage en production | Bêta publique le 7 janvier |
| **Après lancement** | Janv. → mars 2027 | Mesure, corrections, phase 2 | Voir § 8 |

## 3. Chemin critique (à lancer DÈS LE JOUR 1)

Ces actions ne dépendent pas du code et prennent du temps — elles bloquent la mise en production :

1. **Compte Wave Business + accès API** (NINEA, RCCM, pièce d'identité du gérant) — validation de quelques jours.
2. **Compte marchand Orange Money + accès Web Payment** (developer.orange.com / Sonatel) — délai d'activation plus long que Wave ; en attendant, passer par un **agrégateur** (PayDunya ou PayTech) qui couvre Wave + OM.
3. **Nom de domaine** (ex. senmarche.sn ou .com).
4. **Fournisseur SMS** pour les codes OTP.
5. **Photos des produits et des plats** (voir `07_SOURCES_DE_DONNEES_ET_IMAGES.md`).
6. **Enregistrements audio wolof** (≈ 150 courtes phrases/mots).
7. **Premiers partenaires** : 3 à 5 vendeuses de marché (ex. Castors, Tilène) + 1 à 2 **GIE** (transformation de céréales, jus, cosmétiques naturels), avec prix de cession, photos et contrat d'une page.
7 bis. **Contrat partenaire v1 à rédiger** (une page, version numérotée) : dépôt-vente, prix de cession, marge Sen Marché, délai de préparation, qualité/fraîcheur, interdiction de la vente directe au client, droit à l'image et au nom, reversement Wave/OM. C'est ce texte qui sera affiché et accepté en ligne à l'inscription (tâche 3.15) — il bloque la mise en ligne de l'auto-inscription.
8. **Nuancier des fonds de teint** : choisir 2 à 3 marques disponibles à Dakar qui couvrent bien les teints foncés, acheter un testeur de chaque teinte et mesurer leur couleur (voir `04_ARCHITECTURE_TECHNIQUE.md` § 10).
9. **Déclaration à la CDP** (Commission de protection des données personnelles).

> ⚠️ Si la structure juridique (NINEA/RCCM) n'existe pas encore, c'est le premier point bloquant. Option : encaisser au nom d'une structure existante le temps de créer la sienne.

## 4. Ressources humaines

| Qui | Rôle | Charge |
|---|---|---|
| Khalil | Chef de projet technique, développeur full-stack | Temps plein (soirs/week-ends selon contraintes) |
| Claude | Binôme de développement : génération de code, revues, contenus, tests | À la demande |
| Commanditaire | Product owner : validation, partenaires, prix, photos, contenu | 3-5 h/semaine + démo hebdo |
| Saisie catalogue (1 personne) | Saisir produits, prix, photos | ~2 jours en sprint 3-4 |
| Voix wolof (1 personne) | Enregistrer les audios | ½ journée en sprint 4 |
| Agent terrain (1 personne) | Recruter vendeuses et GIE, photos, prix du jour, collecte | Dès le sprint 1, puis quotidien |
| 10-15 testeuses teint | Tester le conseiller sur des teints variés, surtout foncés | Sprint 4 |
| 5-10 testeurs | Tests terrain (profils variés) | Sprint 4 |
| Livreurs (2-3 au départ) | Livraison Dakar (moto Jakarta) | À partir du lancement |

## 5. Ressources techniques et coûts (ordres de grandeur à confirmer)

| Poste | Outil | Coût de départ |
|---|---|---|
| Hébergement app | Vercel (Hobby → Pro) | 0 → ~20 $/mois |
| Base de données | PostgreSQL (Neon ou Supabase) | Offre gratuite au départ |
| Images | Cloudinary (optimisation auto) | Offre gratuite au départ |
| SMS OTP | Fournisseur SMS local ou international | Payé à l'SMS |
| Paiement | Wave (~1 % côté marchand selon contrat) ; Orange Money / agrégateur (~1,5 à 3 % selon contrat) | Commission par transaction |
| IA conseiller | API LLM (Claude ou autre) | Quelques $ à quelques dizaines de $/mois au départ |
| Erreurs & analytics | Sentry, PostHog | Offres gratuites |
| Domaine | .sn ou .com | Annuel |
| Nuancier fonds de teint | Testeurs des teintes vendues + nuancier gris/blanc de calibration | Achat unique |
| Analyse du visage | MediaPipe Face Landmarker (gratuit, sur l'appareil) | 0 |

## 6. Sources de données

Détail dans `07_SOURCES_DE_DONNEES_ET_IMAGES.md`. Résumé :
- Plats et ingrédients : fichier `data/plats.json` fourni (15 plats), à valider par une cuisinière ; livret de recettes à base de produits locaux du ministère de la Santé.
- Produits et prix : relevés terrain chez les vendeurs partenaires (Castors, Tilène, Thiaroye, Kermel, Sandaga…).
- Carte : limites administratives OCHA (HDX, COD-AB Sénégal) — 14 régions, 46 départements.
- Saisonnalité : calendrier fourni dans `data/produits-marche.json`, à confirmer avec les vendeurs.
- Partenaires et GIE : fiche d'inscription remplie en ligne par le vendeur lui-même ou par l'agent (modèle dans `data/partenaires-exemple.json`).
- Fonds de teint : nuancier mesuré par Sen Marché (valeurs de couleur de chaque teinte vendue).

## 7. Risques et parades

| Risque | Probabilité | Impact | Parade |
|---|---|---|---|
| Activation Orange Money trop lente | Haute | Moyen | Agrégateur (PayDunya/PayTech) en attendant |
| Photos / contenus pas prêts | Haute | Haut | Liste des images dès le jour 1 ; placeholders illustrés en attendant |
| Prix qui changent tous les jours (frais) | Haute | Moyen | Mise à jour rapide des prix par le gestionnaire (édition en masse) |
| Délai d'1 mois serré | Moyenne | Haut | Périmètre MVP strict ; tout le reste en phase 2 |
| Conseiller teint imprécis sur peaux foncées | Moyenne | Haut | Réglage sur des teints foncés réels, feuille blanche de calibration, garantie « Bonne teinte » (échange) |
| Le client lit la teinte sur le produit reçu et rachète ailleurs | Moyenne | Faible | Il a déjà acheté chez nous ; on le fidélise avec les points, le réassort en 1 clic et le prix |
| Vendeuses peu à l'aise avec le numérique | Haute | Moyen | Commandes par SMS / WhatsApp vocal, l'agent met à jour prix et stocks ; l'inscription en ligne reste facultative et guidée (une question par écran, audio wolof) |
| Demandes d'inscription en ligne de mauvaise qualité ou fantaisistes | Haute | Moyen | Aucune publication sans validation : appel systématique, visite de l'étal si besoin, refus motivé ; limitation de débit sur le formulaire |
| Partenaire qui tente de vendre en direct au client (contournement) | Moyenne | Moyen | Aucune coordonnée échangée entre client et partenaire, clause du contrat, suspension avec dépublication des produits |
| Afflux de partenaires non géré (dossiers en attente qui s'accumulent) | Moyenne | Moyen | File d'instruction avec délai annoncé au vendeur (« réponse sous 72 h »), inscription des vendeuses prioritaires par l'agent en parallèle |
| Retards de préparation chez les partenaires | Moyenne | Moyen | Tournées de collecte fixes, stock tampon pour les produits secs, note de fiabilité par partenaire |
| Animations qui ralentissent les petits téléphones | Moyenne | Haut | Animations GPU uniquement, « mode léger » auto, tests sur Android d'entrée de gamme |
| Fraude / faux paiements | Faible | Haut | Vérification serveur du statut + signature webhook ; jamais se fier au retour navigateur |
| Livraison (adresses imprécises) | Haute | Moyen | Épingle GPS + repère texte + appel du livreur |

## 8. Après le mois 1 (phase 2, à prioriser selon les chiffres)

1. Livraison dans d'autres régions (Thiès, Mbour, Saint-Louis…), activées région par région sur la carte.
2. Abonnement « panier de la semaine ».
3. Espace vendeur complet, puis éventuellement vraie marketplace (publication immédiate, vendeur maître de son prix) — décision à prendre au vu du cadre juridique et fiscal, le MVP reste en partenariat / dépôt-vente.
4. Commande par WhatsApp / message vocal.
5. Application mobile (Capacitor ou React Native) si besoin.
6. Free Money, carte bancaire.
7. Conseiller IA vocal en wolof.
8. Conseiller teint v2 : poudre, correcteur, rouge à lèvres, soins selon le type de peau ; essai virtuel en réalité augmentée.
9. Réseau de GIE dans les régions (produits locaux de Casamance, du fleuve, du Saloum) livrés vers Dakar.

## 9. Indicateurs de succès (3 premiers mois)

- Commandes payées / semaine
- Taux de réussite des paiements (> 85 %)
- Part des clients qui recommandent (> 35 % à 30 jours)
- Panier moyen et part des petits paniers (< 5 000 FCFA) → preuve d'accessibilité
- Nombre de commandes passées via « Je cuisine… »
- Note moyenne des avis (> 4,3/5)
- Nombre de partenaires actifs (vendeuses + GIE) et part des ventes qui leur revient
- Demandes d'inscription en ligne reçues, taux de validation, délai moyen d'instruction (cible < 72 h)
- Délai moyen entre la validation d'un partenaire et son premier produit publié
- Conseiller teint : taux analyse → achat (> 25 %) et taux d'échange « Bonne teinte » (< 10 %)
