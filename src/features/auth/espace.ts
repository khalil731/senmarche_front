'use server';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { accueilAgent } from '../admin/permissions';
import { affectation } from '../admin/profils';
export async function espace() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { roles: true, firstName: true, isBlocked: true, gender: true },
  });
  if (!user || user.isBlocked) return null;
  const profil = user.roles.includes('AGENT') ? await affectation(session.user.id) : null;
  const lien = user.roles.some((r) => ['ADMIN', 'SUPER_ADMIN', 'GESTIONNAIRE'].includes(r))
    ? '/admin'
    : user.roles.includes('AGENT')
      ? accueilAgent(profil?.actions ?? ['produits'])
      : user.roles.includes('LIVREUR')
        ? '/livreur'
        : '/compte';
  const annonce = (await prisma.setting.findUnique({ where: { key: 'accueil:annonce' } }))
    ?.value as { texte: string; date: number } | null;
  return { annonce, id: session.user.id, nom: user.firstName, lien, profil, genre: user.gender };
}
