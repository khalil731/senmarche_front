// FIREFOX_BINARY=... pnpm exec tsx --env-file=.env tests/browser/catalogue.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { prisma } from '../../src/lib/prisma.ts';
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

async function selectionner(selecteur) {
  return js(
    "const s=document.querySelector(arguments[0]);const option=Array.from(s.options).find(o=>o.value&&!o.disabled);s.value=option.value;s.dispatchEvent(new Event('change',{bubbles:true}));return option.value",
    selecteur,
  );
}
async function confirmerFiche(champ, chemin) {
  await js('document.querySelector(arguments[0]).form.requestSubmit()', champ);
  await jusquConfirmation();
  await until(async () => {
    const path = new URL(await wd('/url')).pathname;
    return path.startsWith('/fr/admin/' + chemin + '/') && !path.endsWith('/nouveau');
  }, 'Ouverture de la fiche ' + chemin);
}
async function testerOffres(produit, code) {
  await visit('admin/promotions');
  await attendreInteractions();
  await keyInput('#promo-code', code);
  await js(
    "const label=Array.from(document.querySelector('#promo-code').form.querySelectorAll('fieldset label')).find(l=>l.textContent.trim()===arguments[0]);label.querySelector('input').click()",
    produit.name,
  );
  for (const [selecteur, date] of [
    ['#promo-debut', '2031-01-01T10:00'],
    ['#promo-fin', '2031-01-02T10:00'],
  ]) {
    await js(
      "const e=document.querySelector(arguments[0]);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,arguments[1]);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))",
      selecteur,
      date,
    );
  }
  await js("document.querySelector('#promo-code').form.requestSubmit()");
  await jusquConfirmation();
  await until(
    async () => !!(await prisma.promoCode.findUnique({ where: { code } })),
    'Code promotion créé',
  );
  await until(() => js("return document.querySelector('#promo-code')?.value===''"), 'Code affiché');
  await js(
    "Array.from(document.querySelectorAll('summary')).find(s=>s.textContent.trim()===arguments[0]).click()",
    'Créer une vente flash',
  );
  await until(() => js("return !!document.querySelector('input[name=titre]')"), 'Formulaire flash');
  await keyInput('input[name=titre]', code);
  await js(
    "const f=document.querySelector('input[name=titre]').form;f.elements.debut.value='2031-01-01T10:00';f.elements.fin.value='2031-01-02T10:00';f.elements[arguments[0]].parentElement.querySelector('input[type=checkbox]').click()",
    produit.id,
  );
  await js(
    "const f=document.querySelector('input[name=titre]').form;f.elements[arguments[0]].value='500';f.requestSubmit()",
    produit.id,
  );
  await jusquConfirmation();
  await until(
    async () =>
      !!(await prisma.flashSale.findFirst({
        where: { title: code, items: { some: { productId: produit.id, salePrice: 500 } } },
      })),
    'Vente flash enregistrée',
  );
}
async function tester(role, width, height) {
  const slug = 'essai-' + randomUUID();
  const code = slug.slice(0, 24).toUpperCase();
  await dimension(width, height);
  try {
    await visit('admin/produits/nouveau');
    await attendreInteractions();
    await keyInput('#p-nom', slug);
    await keyInput('#p-unite', 'pièce');
    await selectionner('#p-categorie');
    if (role !== 'AGENT') await keyInput('#p-prix', '1000');
    await confirmerFiche('#p-nom', 'produits');
    const produit = await prisma.product.findUniqueOrThrow({ where: { slug } });
    assert.equal(produit.name, slug);
    await visit('admin/plats/nouveau');
    await attendreInteractions();
    await keyInput('#d-nom', slug);
    const ingredient = await selectionner('#ing-produit-0');
    await confirmerFiche('#d-nom', 'plats');
    const plat = await prisma.dish.findUniqueOrThrow({
      where: { slug },
      include: { ingredients: true },
    });
    assert.deepEqual(
      plat.ingredients.map((i) => i.productId),
      [ingredient],
    );
    await until(
      () => js("return document.querySelector('#ing-produit-0')?.value===arguments[0]", ingredient),
      'Ingrédient relu sur la fiche',
    );
    if (role !== 'AGENT') await testerOffres(produit, code);
    console.log(
      role,
      width,
      role === 'AGENT'
        ? 'produit et plat validés'
        : 'produit, plat, promotion et vente flash validés',
    );
  } finally {
    await prisma.$transaction(async (tx) => {
      const produit = await tx.product.findUnique({ where: { slug } });
      const promo = await tx.promoCode.findUnique({ where: { code } });
      if (promo) {
        await tx.auditLog.deleteMany({ where: { entityId: promo.id } });
        await tx.setting.deleteMany({ where: { key: 'promo:' + promo.id } });
        await tx.promoCode.delete({ where: { id: promo.id } });
      }
      const vente = await tx.flashSale.findFirst({ where: { title: code } });
      if (vente) {
        await tx.auditLog.deleteMany({ where: { entityId: vente.id } });
        await tx.flashSale.delete({ where: { id: vente.id } });
      }
      const plat = await tx.dish.findUnique({ where: { slug } });
      if (plat) {
        await tx.auditLog.deleteMany({ where: { entityId: plat.id } });
        await tx.dish.delete({ where: { id: plat.id } });
      }
      if (produit) {
        await tx.auditLog.deleteMany({ where: { entityId: produit.id } });
        await tx.product.delete({ where: { id: produit.id } });
      }
    });
  }
}
try {
  const db = new URL(process.env.DATABASE_URL);
  assert.equal(db.host + db.pathname, 'localhost:5433/sen_marche');
  for (const role of ['AGENT', 'GESTIONNAIRE', 'ADMIN', 'SUPER_ADMIN']) {
    await wd('/cookie', 'DELETE');
    await visit('connexion');
    await js("document.querySelector('button[value='+arguments[0]+']').click()", role);
    await until(async () => !(await wd('/url')).endsWith('/connexion'), 'Connexion');
    for (const [width, height] of [
      [390, 844],
      [820, 1180],
      [1440, 900],
    ])
      await tester(role, width, height);
  }
} finally {
  await fermer();
  await prisma.$disconnect();
}
