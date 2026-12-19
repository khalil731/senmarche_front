# Audit de préparation — 19 décembre 2026

## Modifications de cette passe

- Bandeaux de titre de l'administration (y compris les fiches en lecture seule), du livreur et de la fidélité harmonisés avec le tableau de bord. Le compte client reprend le même fond.
- Animations au défilement limitées aux sections directement placées dans l'accueil : entrée, plateau de lecture, sortie. Aucun masquage sur les navigateurs sans support de `animation-timeline: view()` ; aucune animation en mouvement réduit ou économie de données. Les formulaires et tableaux ne sont plus concernés.
- Les illustrations existantes sont conservées. Aucun téléchargement d'image supplémentaire.

## Vérifications de cette passe

- TypeScript : succès.
- ESLint : succès.
- Vitest : 320 tests réussis, aucun ignoré, avec les quatre options TEST_*_LOCAL sur la base locale contrôlée par les tests. Les envois email et prestataires externes restent simulés.
- `git diff --check` : succès.
- Build de production : réussi avec Node natif v24.22.3. Le runtime système provoquait une erreur EPERM lors de l’ouverture du port interne de Turbopack ; aucune modification de la configuration de compilation n’a été nécessaire. Un verrou périmé `.next/dev/lock` pointant vers un processus absent a aussi été retiré pour relancer le serveur de recette.
- Firefox : 312 contrôles responsive et accès réussis sur sept rôles, à 360, 768, 1280 et 1920 px (232 sur les rôles internes, puis 80 client/vendeur). Script reproductible : `tests/browser/responsive.mjs`. Les refus attendus sont vérifiés. Cela ne remplace pas un test sur appareil Android physique.
- L’ancien script `formulaires.mjs` rencontre encore des sélecteurs/parcours obsolètes ; sa suite complète ne constitue pas une validation acquise. Les opérations métier sont couvertes séparément par les tests locaux.

## Sprints 0 à 3 : bilan et limites

Ce bilan croise le backlog, le document 11 et le code consulté. Il ne constitue pas une nouvelle exécution de chaque parcours métier.

| Sprint | Disponible | Reste avant validation complète |
| --- | --- | --- |
| 0 | Projet, Prisma, thèmes, données, scripts de premier administrateur | Hébergement, PostgreSQL de préproduction, secrets, migrations, observabilité et build à valider |
| 1 | Catalogue, accueil, recherche, fiches, français/anglais | Recette visuelle 360–1920 px ; pages partenaires encore en contradiction avec la décision de ne pas recruter ; garantie Bonne teinte suspendue |
| 2 | Compte, panier, adresses, commandes, suivi ; Brevo et invitations | Test réel Brevo ; comptes clients de recette à préparer ; paiements Wave/PayDunya jamais validés chez les prestataires |
| 3 | Administration, rôles, commandes, catalogue, fidélité, promotions, livreur, journal | Remboursements prestataires non validés ; différence de remplacement réglée manuellement ; notifications de remplacement reportées ; courbes KPI encore annoncées comme manquantes dans CLAUDE.md |

Les tâches partenaires 3.12, 3.13, 3.15–3.18 sont suspendues par décision métier. Le nuancier 3.14 attend les réponses du cadrage. Elles ne doivent pas être annoncées comme livrées.

## Recette sans SMS

Brevo est déjà utilisé par `src/lib/mail.ts`, les codes email et les invitations du personnel. Le template possède le nom, le monogramme SM, les couleurs, un code ou bouton et une version texte. Il reste à tester sa réception et son rendu dans Gmail/mobile.

Configurer `BREVO_API_KEY` et `SENMARCHE_MAIL_FROM` sur le serveur avec un expéditeur validé. Ne pas placer ces valeurs dans Git ou les variables NEXT_PUBLIC. Aucun compte Brevo n'a été ouvert ni modifié pendant cette passe.

Le personnel peut recevoir son invitation si son adresse est renseignée par le super administrateur. La connexion email ne crée pas de client : l'inscription reste téléphonique. Pour la préproduction privée, utiliser les comptes et codes de recette explicitement prévus dans le document 11, puis renseigner leur email. Ne pas ouvrir ces mécanismes de recette au public.

## Conditions de mise en ligne

1. Obtenir un build de production réussi dans l'environnement cible.
2. Configurer PostgreSQL, URL publique, secret d'authentification, Brevo et secrets des tâches planifiées ; appliquer les migrations et créer le premier super administrateur.
3. Réserver la préproduction aux testeurs et activer uniquement les options de recette nécessaires ; aucun paiement réel ne doit être annoncé comme opérationnel.
4. Vérifier réception des invitations et codes, connexion/déconnexion, expiration des codes et accès des rôles.
5. Refaire les parcours client, super admin, admin, gestionnaire, agent et livreur à 360, 768, 1280 et 1920 px : menus, tableaux, formulaires, clavier, réduction des animations. Vérifier aussi les profils d'agents personnalisés.
6. Tester panier → paiement démo → préparation → livraison → fidélité, annulation et réclamation avec photo. Vérifier les tâches planifiées et sauvegardes.

**Décision : build et matrice responsive validés ; configuration et recette Brevo, environnement hébergé et vérifications externes encore nécessaires.** La production publique nécessite en plus les validations prestataires et métier listées ci-dessus.
