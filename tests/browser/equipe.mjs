// pnpm exec tsx --env-file=.env tests/browser/equipe.mjs
import assert from 'node:assert/strict';
import { randomInt, randomUUID } from 'node:crypto';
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

async function compte(role, profil, phone, email) {
  await visit('admin/utilisateurs');
  await attendreInteractions();
  await js(
    "Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Créer un compte').click()",
  );
  await keyInput('#compte-prenom', 'Awa');
  await keyInput('#compte-telephone', phone);
  await keyInput('#compte-email', email);
  await js(
    "const f=document.querySelector('#compte-email').form;Array.from(f.querySelectorAll('fieldset label')).find(l=>l.textContent.trim()===arguments[0]).querySelector('input').click()",
    role === 'AGENT' ? 'Agent terrain' : 'Livreur',
  );
  if (role === 'AGENT')
    await js(
      "const s=document.querySelector('#compte-email').form.querySelector('select');s.value=arguments[0];s.dispatchEvent(new Event('change',{bubbles:true}))",
      profil,
    );
  await js("document.querySelector('#compte-email').form.requestSubmit()");
  await jusquConfirmation();
  await until(async () => !!(await prisma.user.findUnique({ where: { email } })), 'Compte créé');
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  assert.ok(user.roles.includes(role));
  assert.equal(user.phone, phone);
  if (role === 'AGENT') {
    const affectation = await prisma.setting.findUniqueOrThrow({
      where: { key: 'agent:' + user.id },
    });
    assert.equal(affectation.value.nom, profil);
  }
  await until(() => js("return !document.querySelector('#compte-email')"), 'Formulaire fermé');
  await wd('/url', 'POST', { url: 'about:blank' });
  await visit('admin/utilisateurs?q=' + encodeURIComponent(phone));
  await attendreInteractions();
  for (const [label, etat] of [
    ['Bloquer', true],
    ['Débloquer', false],
  ]) {
    const action =
      "const ligne=Array.from(document.querySelectorAll('li')).find(l=>l.textContent.includes(arguments[0]));const b=Array.from(ligne?.querySelectorAll('button')??[]).find(b=>b.textContent.trim()===arguments[1]);if(!b||b.disabled)return false;b.click();return true";
    await until(() => js(action, phone, label), 'Action disponible ' + label);
    await jusquConfirmation();
    await until(
      async () => (await prisma.user.findUniqueOrThrow({ where: { email } })).isBlocked === etat,
      label + ' enregistré',
    );
  }
}

async function tester(width, height) {
  await dimension(width, height);
  const profil = 'Stock test ' + randomUUID().slice(0, 8);
  const key = 'profil:' + profil.toLowerCase();
  const emails = [];
  try {
    await visit('admin/utilisateurs');
    await attendreInteractions();
    await keyInput('#editeur input[name=nom]', profil);
    await js(
      "const f=document.querySelector('#editeur');f.querySelector('[value=stock]').click();f.requestSubmit()",
    );
    await jusquConfirmation();
    await until(
      () =>
        js(
          "return Array.from(document.querySelectorAll('#profils strong')).some(s=>s.textContent===arguments[0])",
          profil,
        ),
      'Profil enregistré',
    );
    for (const role of ['LIVREUR', 'AGENT']) {
      const email = randomUUID() + '@senmarche.invalid';
      emails.push(email);
      const phone = '+22177' + String(randomInt(1000000, 9999999));
      await compte(role, profil, phone, email);
    }
  } finally {
    await prisma.$transaction(async (tx) => {
      const users = await tx.user.findMany({
        where: { email: { in: emails } },
        select: { id: true },
      });
      for (const u of users) {
        await tx.auditLog.deleteMany({ where: { entity: 'User', entityId: u.id } });
        await tx.setting.deleteMany({ where: { key: 'agent:' + u.id } });
        await tx.user.delete({ where: { id: u.id } });
      }
      await tx.setting.deleteMany({ where: { key } });
      await tx.auditLog.deleteMany({ where: { entity: 'Profil', entityId: profil } });
    });
  }
}
try {
  const db = new URL(process.env.DATABASE_URL);
  assert.equal(db.host + db.pathname, 'localhost:5433/sen_marche');
  for (const role of ['ADMIN', 'SUPER_ADMIN']) {
    await wd('/cookie', 'DELETE');
    await visit('connexion');
    await js("document.querySelector('button[value='+arguments[0]+']').click()", role);
    await until(async () => !(await wd('/url')).endsWith('/connexion'), 'Connexion');
    for (const [w, h] of [
      [390, 844],
      [820, 1180],
      [1440, 900],
    ]) {
      await tester(w, h);
      console.log(role, w, 'profil, agent, livreur, blocage et déblocage validés');
    }
  }
} finally {
  await fermer();
  await prisma.$disconnect();
}
