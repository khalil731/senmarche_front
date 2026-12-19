// Démarrer le serveur avec pnpm dev:demo et geckodriver --port 4447.
// FIREFOX_BINARY peut désigner l'exécutable Firefox de la machine.
import assert from 'node:assert/strict';

import { wd, js, visit, until, dimension, fermer, attendreInteractions } from './firefox.mjs';
const staff = [
  'admin',
  'admin/produits',
  'admin/produits/nouveau',
  'admin/plats',
  'admin/plats/nouveau',
  'admin/promotions',
  'admin/utilisateurs',
  'admin/utilisateurs/profils',
  'admin/commandes',
  'admin/journal',
  'admin/fidelite',
  'admin/reclamations',
];
const shop = [
  '',
  'compte',
  'compte/fidelite',
  'devenir-partenaire/demande',
  'marche',
  'produit-public',
  'recherche',
  'panier',
  'livreur',
];
let count = 0;
const failures = [];
try {
  for (const role of [
    'SUPER_ADMIN',
    'ADMIN',
    'GESTIONNAIRE',
    'AGENT',
    'LIVREUR',
    'CLIENT',
    'VENDEUR',
  ].filter(role => !process.env.TEST_ROLES || process.env.TEST_ROLES.split(',').includes(role))) {
    await wd('/cookie', 'DELETE');
    await visit('connexion');
    await js("document.querySelector('button[value='+arguments[0]+']').click()", role);
    await until(async () => !(await wd('/url')).endsWith('/connexion'), 'Connexion ' + role);
    const paths = ['CLIENT', 'LIVREUR', 'VENDEUR'].includes(role)
      ? [...shop, 'admin/utilisateurs']
      : [...staff];
    for (const path of paths) {
      if (path === 'produit-public') {
        const href = await js('return document.querySelector(\'a[href^="/fr/produit/"]\')?.href');
        assert.ok(href, 'Le catalogue affiche un produit publié');
        await wd('/url', 'POST', { url: href });
      } else await visit(path);
      await until(
        () => js("return !!document.querySelector('h1')?.textContent"),
        'Titre attendu sur ' + path,
      );
      for (const [width, height] of [
        [360, 800],
        [768, 1024],
        [1280, 900],
        [1920, 1080],
      ]) {
        try {
          await dimension(width, height);
          assert.equal(await js('return innerWidth'), width);
          const title = await js("return document.querySelector('h1')?.textContent");
          const denied =
            (role === 'AGENT' && !/^admin\/(produits|plats)/.test(path)) ||
            (role === 'GESTIONNAIRE' &&
              ['admin/utilisateurs', 'admin/utilisateurs/profils', 'admin/journal'].includes(
                path,
              )) ||
            (['CLIENT', 'LIVREUR', 'VENDEUR'].includes(role) && path.startsWith('admin')) ||
            ((role === 'CLIENT' || role === 'VENDEUR') && path === 'livreur');
          assert.ok(title);
          assert.equal(title === '404', denied);
          if (!denied) {
            await attendreInteractions();
            await js("document.querySelectorAll('details').forEach(d=>d.open=true)");
            assert.ok(
              await js('return document.documentElement.scrollWidth <= innerWidth + 1'),
              'Débordement horizontal',
            );
          }
          count++;
        } catch (error) {
          failures.push([role, path, width, error.message]);
          console.error('ÉCHEC', role, path, width, error.message);
        }
      }
    }
    console.log(role, count);
  }
} finally {
  await fermer();
}
console.log(count + ' vérifications réussies, ' + failures.length + ' échecs');
if (failures.length) process.exitCode = 1;
