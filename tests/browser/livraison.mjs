// Test local avec une commande, un client et un produit temporaires par format.
// NODE_ENV=development SENMARCHE_DEMO=1 pnpm exec tsx --env-file=.env tests/browser/livraison.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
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
import { prisma } from '../../src/lib/prisma.ts';
import { auth } from '../../src/lib/auth.ts';

async function donnees() {
  return prisma.$transaction(async (tx) => {
    const region = await tx.region.findFirstOrThrow();
    const categorie = await tx.category.findFirstOrThrow({ where: { universe: 'MARCHE' } });
    const ref = randomUUID();
    const client = await tx.user.create({
      data: {
        name: 'Test livraison',
        firstName: null,
        email: ref + '@senmarche.invalid',
        roles: ['CLIENT'],
      },
    });
    const adresse = await tx.address.create({
      data: { userId: client.id, regionId: region.id, district: 'Plateau' },
    });
    const article = await tx.product.create({
      data: {
        name: 'Test livraison',
        slug: 'test-' + ref,
        categoryId: categorie.id,
        universe: 'MARCHE',
        price: 1000,
        saleUnit: 'pièce',
        stock: 1,
        images: [],
      },
    });
    const commande = await tx.order.create({
      data: {
        number: 'TEST-' + ref,
        customerId: client.id,
        addressId: adresse.id,
        courierId: 'demo-livreur',
        status: 'EN_LIVRAISON',
        deliveryCode: '1234',
        deliveryFee: 0,
        subtotal: 1000,
        total: 1000,
        expiresAt: new Date(Date.now() + 600000),
        items: {
          create: { name: article.name, productId: article.id, quantity: 1, unitPrice: 1000 },
        },
      },
    });
    return { client, article, commande };
  });
}

async function tester(width, height) {
  await dimension(width, height);
  await visit('connexion');
  await wd('/cookie', 'DELETE');
  await visit('connexion');
  await until(
    () => js("return !!document.querySelector('button[value=LIVREUR]')"),
    'Comptes de test du livreur',
  );
  await js("document.querySelector('button[value=LIVREUR]').click()");
  await until(
    async () => new URL(await wd('/url')).pathname.endsWith('/livreur'),
    'Connexion du livreur',
  );
  const { client, article, commande } = await donnees();
  try {
    await visit('livreur');
    await attendreInteractions();
    const code = '#code-' + commande.id;
    await keyInput(code, '0000');
    await js('document.querySelector(arguments[0]).nextElementSibling.click()', code);
    await jusquConfirmation();
    await until(
      () =>
        js(
          'return !!document.querySelector(arguments[0]).parentElement.nextElementSibling.textContent',
          code,
        ),
      'Code incorrect signalé',
    );
    const input = await wd('/element', 'POST', { using: 'css selector', value: code });
    await wd('/element/' + Object.values(input)[0] + '/clear', 'POST', {});
    await keyInput(code, '1234');
    await js('document.querySelector(arguments[0]).nextElementSibling.click()', code);
    await jusquConfirmation();
    await until(
      async () =>
        (await prisma.order.findUniqueOrThrow({ where: { id: commande.id } })).status === 'LIVREE',
      'Remise confirmée',
    );
    await wd('/url', 'POST', { url: 'about:blank' });
    await visit('connexion');
    const ctx = await auth.$context;
    const session = await ctx.test.login({ userId: client.id });
    await wd('/cookie', 'DELETE');
    for (const cookie of session.cookies)
      await wd('/cookie', 'POST', {
        cookie: { name: cookie.name, value: cookie.value, path: '/', httpOnly: true },
      });
    await visit('bienvenue');
    await attendreInteractions();
    const bouton = (texte) =>
      js(
        "Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()===arguments[0]).click()",
        texte,
      );
    await bouton('Continuer');
    await until(
      () => js("return !!document.querySelector('section [role=alert]')"),
      'Prénom obligatoire',
    );
    await keyInput('input[autocomplete=given-name]', 'Awa');
    await bouton('Continuer');
    await js("document.querySelector('button[aria-pressed]').click()");
    await bouton('Continuer');
    await bouton('Terminer et ouvrir mon compte');
    await until(
      async () => new URL(await wd('/url')).pathname === '/fr/compte',
      'Compte client ouvert',
    );
    await attendreInteractions();
    await keyInput('input[autocomplete=given-name]', ' Fatou');
    await js("document.querySelector('input[autocomplete=given-name]').form.requestSubmit()");
    await until(
      () =>
        js(
          "return !!document.querySelector('input[autocomplete=given-name]').form.querySelector('[role=status]')",
        ),
      'Profil sauvegardé',
    );
    assert.equal(
      (await prisma.user.findUniqueOrThrow({ where: { id: client.id } })).firstName,
      'Awa Fatou',
    );
    await wd('/url', 'POST', { url: 'about:blank' });
    await visit('compte/fidelite');
    await attendreInteractions();
    assert.equal(
      await js("return !!document.querySelector('input[name=code]')"),
      false,
      'Parrainage clôturé après la livraison',
    );
    await visit('devenir-partenaire/demande');
    await attendreInteractions();
    await keyInput('#demande-nom', article.slug);
    await keyInput('#demande-telephone', '770000' + String(width).padStart(4, '0').slice(-3));
    await js("document.querySelector('input[name=consentement]').click()");
    await js("document.querySelector('#demande-nom').form.requestSubmit()");
    await until(
      () => js("return !!document.querySelector('[role=status] h2')"),
      'Demande partenaire enregistrée',
    );
    await visit('commande/' + commande.number + '/suivi');
    await attendreInteractions();
    await keyInput('#reclamation-commentaire', 'Emballage endommagé à la réception.');
    await js("document.querySelector('#reclamation-commentaire').form.requestSubmit()");
    await until(
      async () =>
        (await prisma.claim.count({ where: { orderId: commande.id, userId: client.id } })) === 1,
      'Réclamation enregistrée',
    );
    await until(
      () => js("return !document.querySelector('#reclamation-commentaire')"),
      'Formulaire de réclamation fermé',
    );
    await wd('/url', 'POST', { url: 'about:blank' });
    await visit('produit/' + article.slug);
    await until(
      () => js("return !!document.querySelector('#avis-commentaire')"),
      'Formulaire avis affiché',
    );
    await attendreInteractions();
    await js('document.querySelector(\'input[name=note][value="4"]\').click()');
    await keyInput('#avis-commentaire', 'Avis de test après livraison.');
    await js("document.querySelector('#avis-commentaire').form.requestSubmit()");
    await until(
      async () =>
        (await prisma.review.count({
          where: { productId: article.id, userId: client.id, rating: 4 },
        })) === 1,
      'Avis enregistré',
    );
    await until(
      () =>
        js(
          "return document.body.textContent.includes('Merci, votre avis est publié.') || Array.from(document.querySelectorAll('section li p')).some(p=>p.textContent==='Avis de test après livraison.')",
        ),
      'Avis affiché',
    );
    assert.ok(await js('return document.documentElement.scrollWidth <= innerWidth+1'));
    await wd('/url', 'POST', { url: 'about:blank' });
    await visit('compte');
    await attendreInteractions();
    await js("document.querySelector('.sessionBar button[data-confirmer]').click()");
    await jusquConfirmation();
    await until(
      async () => new URL(await wd('/url')).pathname === '/fr/connexion',
      'Déconnexion réussie',
    );
    console.log(
      width +
        ' px : remise, onboarding, profil, parrainage, partenaire, réclamation, avis et déconnexion validés',
    );
  } finally {
    await prisma.$transaction([
      prisma.partner.deleteMany({ where: { name: article.slug, source: 'AUTO_INSCRIPTION' } }),
      prisma.auditLog.deleteMany({
        where: { OR: [{ entityId: commande.id }, { userId: client.id }] },
      }),
      prisma.order.delete({ where: { id: commande.id } }),
      prisma.review.deleteMany({ where: { userId: client.id, productId: article.id } }),
      prisma.product.delete({ where: { id: article.id } }),
      prisma.user.delete({ where: { id: client.id } }),
    ]);
  }
}
try {
  const db = new URL(process.env.DATABASE_URL);
  assert.equal(db.host + db.pathname, 'localhost:5433/sen_marche');
  assert.equal(process.env.SENMARCHE_DEMO, '1');
  for (const [width, height] of [
    [390, 844],
    [820, 1180],
    [1440, 900],
  ])
    await tester(width, height);
} finally {
  await fermer();
  await prisma.$disconnect();
}
