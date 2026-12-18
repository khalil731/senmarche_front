import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { redirect } from '@/i18n/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const roles = ['CLIENT', 'VENDEUR', 'LIVREUR', 'AGENT', 'GESTIONNAIRE', 'ADMIN', 'SUPER_ADMIN'] as const;

async function autorise(action: boolean) {
  if (process.env.NODE_ENV !== 'development' || process.env.SENMARCHE_DEMO !== '1') return false;
  const db = new URL(process.env.DATABASE_URL!);
  const h = await headers();
  const hote = h.get('host') ?? '';
  // Poste de développement uniquement : localhost ou 127.0.0.1, quel que soit le port.
  const hoteLocal = /^(localhost|127\.0\.0\.1):\d{2,5}$/.test(hote);
  return (
    db.host === 'localhost:5433' &&
    db.pathname === '/sen_marche' &&
    hoteLocal &&
    (!action || h.get('origin') === `http://${hote}`)
  );
}

async function connecter(form: FormData) {
  'use server';
  if (!(await autorise(true))) notFound();
  const role = roles.find((r) => r === form.get('role'));
  if (!role) notFound();
  const id = 'demo-' + role.toLowerCase();
  const email = id + '@senmarche.invalid';
  const user = await prisma.user.upsert({
    where: { id },
    update: {},
    create: { id, email, name: 'Demo ' + role, firstName: 'Demo', roles: [role] },
  });
  if (user.isBlocked || user.email !== email || user.roles.length !== 1 || user.roles[0] !== role)
    notFound();
  const ctx = await auth.$context;
  const { cookies: sessionCookies } = await ctx.test.login({ userId: id });
  const jar = await cookies();
  for (const c of sessionCookies)
    jar.set(c.name, c.value, { httpOnly: true, sameSite: 'lax', path: '/' });
  const href =
    role === 'CLIENT' || role === 'VENDEUR'
      ? '/compte'
      : role === 'AGENT'
        ? '/admin/produits'
        : role === 'LIVREUR'
          ? '/livreur'
          : '/admin';
  redirect({ locale: form.get('locale') === 'en' ? 'en' : 'fr', href });
}

export async function ComptesTest() {
  if (!(await autorise(false))) return null;
  const locale = await getLocale();
  const t = await getTranslations();
  return (
    <form action={connecter} className="mx-auto mt-6 max-w-md rounded-card bg-soft p-4">
      <input type="hidden" name="locale" value={locale} />
      <h2 className="mb-3 font-bold">{t('comptesTest')}</h2>
      <div className="grid grid-cols-2 gap-2">
        {roles.map((role) => (
          <button
            key={role}
            name="role"
            value={role}
            className="rounded-xl border bg-background p-2 text-sm hover:text-primary"
          >
            {t(`admin.utilisateurs.roles.${role}`)}
          </button>
        ))}
      </div>
    </form>
  );
}
