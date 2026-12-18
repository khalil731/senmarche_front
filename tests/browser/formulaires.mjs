// Démarrer le serveur avec pnpm dev:demo et geckodriver --port 4447.
// FIREFOX_BINARY peut désigner l'exécutable Firefox de la machine.
import assert from 'node:assert/strict';

import {
  wd,
  js,
  visit,
  until,
  keyInput,
  jusquConfirmation,
  dimension,
  fermer,
  attendreInteractions,
} from './firefox.mjs';
const staff = [
  'admin',
  'admin/produits',
  'admin/produits/nouveau',
  'admin/plats',
  'admin/plats/nouveau',
  'admin/promotions',
  'admin/utilisateurs',
  'admin/commandes',
  'admin/journal',
  'admin/fidelite',
  'admin/reclamations',
];
const shop = [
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
  ]) {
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
        [390, 844],
        [820, 1180],
        [1440, 900],
      ]) {
        try {
          await dimension(width, height);
          assert.equal(await js('return innerWidth'), width);
          const title = await js("return document.querySelector('h1')?.textContent");
          const denied =
            (role === 'AGENT' && !/^admin\/(produits|plats)/.test(path)) ||
            (role === 'GESTIONNAIRE' && ['admin/utilisateurs', 'admin/journal'].includes(path)) ||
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
            // Soumettre les formulaires incomplets à la validation native.
            await js(`for(const f of document.forms){
              if(f.noValidate || !f.getClientRects().length || f.checkValidity()) continue;
              let invalid=false;
              f.addEventListener('invalid',()=>invalid=true,{capture:true,once:true});
              f.requestSubmit();
              if(!invalid)throw Error('Validation native absente');
            }`);
            if (path.endsWith('/nouveau')) {
              const prefix = path.includes('produits') ? 'p' : 'd';
              const nom = '#' + prefix + '-nom',
                slug = '#' + prefix + '-slug';
              await keyInput(nom, ' Riz');
              const values = await js(
                'return arguments[0].map(s=>document.querySelector(s).value)',
                [nom, slug],
              );
              assert.equal(values[1], values[0].trim().toLowerCase().replaceAll(' ', '-'));
            }
            if (path === 'admin/promotions') {
              await js(
                "document.querySelector('#promo-code').form.querySelectorAll('fieldset input[type=checkbox]')[0].click()",
              );
              await js(
                "document.querySelector('#promo-code').form.querySelectorAll('fieldset input[type=checkbox]')[1].click()",
              );
              await until(
                () =>
                  js(
                    "return document.querySelector('#promo-code').form.querySelector('legend').textContent.endsWith('2')",
                  ),
                'Deux produits sélectionnés',
              );
              await js(
                "document.querySelector('#promo-code').form.querySelector('fieldset button').click()",
              );
            }
            if (path === 'compte') {
              await js(
                "Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Ajouter une adresse').click()",
              );
              await until(
                () => js("return !!document.querySelector('form[novalidate] h3')"),
                'Formulaire adresse',
              );
              await js(
                "document.querySelector('form[novalidate] h3').closest('form').requestSubmit()",
              );
              await until(
                () => js("return !!document.querySelector('form [aria-invalid=true]')"),
                'Adresse vide',
              );
              const adresseTest = 'Adresse de test ' + crypto.randomUUID().slice(0, 8);
              const form = 'form[novalidate]';
              await keyInput(form + ' input[maxlength="40"]', adresseTest);
              await keyInput(form + ' input[maxlength="100"]', 'Plateau');
              await js(
                "document.querySelector('form[novalidate] h3').closest('form').requestSubmit()",
              );
              await until(
                () =>
                  js(
                    "return Array.from(document.querySelectorAll('li h3')).some(h=>h.textContent.includes(arguments[0]))",
                    adresseTest,
                  ),
                'Adresse enregistrée',
              );
              await js(
                "Array.from(document.querySelectorAll('li h3')).find(h=>h.textContent.includes(arguments[0])).closest('li').querySelector('button[data-confirmer]').click()",
                adresseTest,
              );
              await jusquConfirmation();
              await until(
                () =>
                  js(
                    "return !Array.from(document.querySelectorAll('li h3')).some(h=>h.textContent.includes(arguments[0]))",
                    adresseTest,
                  ),
                'Adresse supprimée',
              );
            }
            if (
              path === 'compte/fidelite' &&
              (await js("return !!document.querySelector('input[name=code]')"))
            ) {
              await keyInput('input[name=code]', 'CODE-ABSENT');
              await js("document.querySelector('input[name=code]').form.requestSubmit()");
              await until(
                () =>
                  js(
                    "return !!document.querySelector('input[name=code]').form.querySelector('[role=alert]')",
                  ),
                'Code parrain invalide',
              );
            }
            if (path === 'admin/journal') {
              await js(
                "const q=document.querySelector('input[name=q]');q.value='Demo';q.form.requestSubmit()",
              );
              await until(
                async () => new URL(await wd('/url')).searchParams.get('q') === 'Demo',
                'Filtre du journal',
              );
            }
            if (path === 'admin/utilisateurs') {
              await js(
                `const f=document.getElementById('editeur'); f.elements.nom.value='Profil temporaire';f.requestSubmit();`,
              );
              await until(
                () =>
                  js(
                    "return !!document.querySelector('dialog[aria-labelledby=confirmation-titre][open]')",
                  ),
                'Confirmation absente',
              );
              await js(
                "document.querySelector('dialog[aria-labelledby=confirmation-titre] button').click()",
              );
              const fixture = 'Test navigateur ' + crypto.randomUUID().slice(0, 8);
              await js(
                `const f=document.getElementById('editeur');f.elements.nom.value=arguments[0];const stock=f.querySelector('[value=stock]');if(!stock.checked)stock.click();f.requestSubmit()`,
                fixture,
              );
              await jusquConfirmation();
              await until(
                () =>
                  js(
                    "return Array.from(document.querySelectorAll('#profils strong')).some(x=>x.textContent===arguments[0])",
                    fixture,
                  ),
                'Création du profil',
              );
              await js(
                "Array.from(document.querySelectorAll('#profils strong')).find(x=>x.textContent===arguments[0]).closest('form').requestSubmit()",
                fixture,
              );
              await jusquConfirmation();
              await until(
                () =>
                  js(
                    "return !Array.from(document.querySelectorAll('#profils strong')).some(x=>x.textContent===arguments[0])",
                    fixture,
                  ),
                'Suppression du profil',
              );
            }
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
