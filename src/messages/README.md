# Textes de l'interface

Règle n° 5 de `CLAUDE.md` : **aucun texte en dur dans les composants**. Tout vit ici.

- `fr.json` — français, langue de référence.
- `wo.json` — wolof. Doit avoir exactement les mêmes clés que `fr.json`.
- Toute nouvelle clé est ajoutée aux deux fichiers dans le même changement ; sa valeur wolof doit être renseignée avant livraison.
- Les pages sont préfixées par la langue (`/fr/...` ou `/wo/...`). Le sélecteur conserve la page et ses paramètres.

## ⚠️ Relecture wolof à faire

Les traductions de `wo.json` sont une **première passe écrite par un non-locuteur**.
Elles doivent être relues et corrigées par une personne wolophone avant la bêta
(tâche 1.8 du backlog, `docs/03_SPRINTS.md`). Points à vérifier en priorité :

- l'orthographe officielle (décret 2005-990 : `ñ`, `ë`, `à`, consonnes géminées) ;
- le niveau de langue : on vise le wolof parlé à Dakar, pas le wolof académique ;
- les emprunts au français assumés (`marse`, `panyee`, `Wave`) plutôt que des
  néologismes que personne n'emploie ;
- la cohérence avec les `nomWolof` de `data/produits-marche.json` et `data/plats.json`.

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
