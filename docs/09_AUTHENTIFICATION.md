# Authentification et SMS

La connexion est disponible sur `/fr/connexion` et `/wo/connexion`. Le numéro
est vérifié par un code à usage unique via Better Auth. La connexion Google est
facultative et n’apparaît que lorsque ses deux identifiants sont configurés.

## Secrets de l’application

Copier `.env.example` vers `.env`, renseigner la base PostgreSQL, puis générer
un secret Better Auth aléatoire d’au moins 32 caractères :

```sh
openssl rand -base64 32
```

Utiliser le résultat pour `BETTER_AUTH_SECRET`, puis définir `BETTER_AUTH_URL`
et `NEXT_PUBLIC_APP_URL` sur l’origine réelle de l’application. Ne pas exposer
les secrets dans des variables `NEXT_PUBLIC_*`.

## SMS Orange Sénégal

1. Créer une application sur [Orange Developer](https://developer.orange.com/).
2. Souscrire à l’API SMS Sénégal et acheter un pack SMS.
3. Renseigner l’identifiant et le secret de l’application dans
   `SMS_API_CLIENT_ID` et `SMS_API_CLIENT_SECRET`.
4. Confirmer auprès d’Orange que le nom d’émetteur est autorisé, puis le mettre
   dans `SMS_SENDER_NAME` (11 caractères alphanumériques maximum).

Le code utilise le jeton OAuth Orange et le point d’envoi SMS Sénégal. L’API
Orange doit avoir un contrat actif et un solde SMS positif. Sans ces secrets,
l’envoi échoue de façon fermée : aucun code de test n’est accepté à la place du
SMS.

Documentation : [API SMS Sénégal](https://developer.orange.com/apis/sms-sn/),
[démarrage et authentification OAuth](https://developer.orange.com/apis/sms/getting-started).

## Connexion Google (facultative)

Créer un client OAuth Web et ajouter l’URI de redirection autorisée :

- Local : `http://localhost:3000/api/auth/callback/google`
- Production : `https://<domaine>/api/auth/callback/google`

Placer le client ID et le secret dans `GOOGLE_CLIENT_ID` et
`GOOGLE_CLIENT_SECRET`. Better Auth ne propose pas le bouton Google tant que
les deux valeurs ne sont pas renseignées.

## Base de données

La migration `20261210140000_better_auth_phone_otp` ajoute les tables de session,
de compte OAuth, de vérification et de limitation des demandes OTP. Appliquer les
migrations avec `pnpm db:migrate` en développement ou `prisma migrate deploy` au
déploiement.
