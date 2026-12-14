# Textes de l'interface

Règle n° 5 de `CLAUDE.md` : **aucun texte en dur dans les composants**. Tout vit ici.

- `fr.json` — français, langue de référence.
- `en.json` — anglais. Doit avoir exactement les mêmes clés que `fr.json`.
- Toute nouvelle clé est ajoutée aux deux fichiers dans le même changement ; sa valeur anglaise doit être renseignée avant livraison.
- Les pages sont préfixées par la langue (`/fr/...` ou `/en/...`). Le sélecteur conserve la page et ses paramètres.

Les noms wolof restent présents dans les données pour la recherche et les
enregistrements audio. Le contenu écrit de l’interface est proposé en français
ou en anglais ; les boutons audio continuent de lire les fichiers wolof.

## Conventions de nommage

Un espace de noms par écran ou par composant partagé, en français, en camelCase :

```json
{
  "commun": { "...": "boutons et messages réutilisés partout" },
  "accueil": { "...": "textes propres à la page d'accueil" }
}
```

Côté serveur : `const t = await getTranslations('accueil')` puis `t('titre')`.
Côté client : `const t = useTranslations('accueil')`.
