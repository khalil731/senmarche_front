import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { wd, js, visit, until, dimension, fermer } from './firefox.mjs';
const output = '/tmp/senmarche-recette';
await mkdir(output, { recursive: true });
try {
  for (const width of [360, 768, 1280, 1920]) {
    await dimension(width, 900);
    await visit('');
    await until(
      () => js("return !!document.querySelector('[data-accueil] > section')"),
      'Accueil chargé',
    );
    assert.ok(await js('return document.documentElement.scrollWidth <= innerWidth + 1'));
    await js('window.scrollTo(0, document.body.scrollHeight / 2)');
    await writeFile(
      `${output}/accueil-${width}.png`,
      Buffer.from(await wd('/screenshot'), 'base64'),
    );
    await js("document.documentElement.dataset.motion='reduced'");
    assert.ok(
      await js(
        "return [...document.querySelectorAll('[data-accueil] > section')].every(s=>getComputedStyle(s).animationName==='none')",
      ),
    );
    await js('delete document.documentElement.dataset.motion;window.scrollTo(0,0)');
    console.log('Accueil', width, 'sans débordement, mouvement réduit respecté');
  }
  for (const [role, path] of [['SUPER_ADMIN', 'admin'], ['AGENT', 'admin/produits'], ['LIVREUR', 'livreur'], ['CLIENT', 'compte']]) {
    await wd('/cookie', 'DELETE');
    await visit('connexion');
    await js("document.querySelector('button[value='+arguments[0]+']').click()", role);
    await until(async () => !(await wd('/url')).endsWith('/connexion'), 'Connexion ' + role);
    await visit(path);
    for (const width of [360, 1280]) {
      await dimension(width, 900);
      await writeFile(`${output}/${role}-${width}.png`, Buffer.from(await wd('/screenshot'), 'base64'));
    }
  }
} finally {
  await fermer();
}
