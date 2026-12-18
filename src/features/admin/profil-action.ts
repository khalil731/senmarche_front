'use server';
import { verifierRole } from '@/features/auth/roles-serveur';
import { ROLES_SUPERVISION } from '@/features/auth/roles';
import { prisma } from '@/lib/prisma';
import { standard } from './permissions';
import { modele } from './profils';
import { revalidatePath } from 'next/cache';

export async function creerProfil(_: string, form: FormData) {
  const role = await verifierRole(ROLES_SUPERVISION);
  if (!role.autorise) return 'Accès refusé';
  const p = modele.safeParse({ nom: form.get('nom'), actions: form.getAll('actions') });
  if (!p.success) return 'Choisissez un nom et au moins une section accessible.';
  const key = 'profil:' + p.data.nom.toLowerCase();
  const avant = await prisma.setting.findUnique({ where: { key } });
  if (
    !role.acteur.roles.includes('SUPER_ADMIN') &&
    (!p.data.actions.every(standard) ||
      (avant && !modele.parse(avant.value).actions.every(standard)))
  )
    return 'Action réservée au super admin';
  const journal = { userId: role.acteur.id, entity: 'Profil', entityId: p.data.nom, diff: p.data };
  try {
    if (form.get('modifier') === 'on') {
      await prisma.setting.update({
        where: { key: 'profil:' + p.data.nom.toLowerCase() },
        data: { value: p.data },
      });
      await prisma.auditLog.create({ data: { ...journal, action: 'PROFIL_MODIFIE' } });
      revalidatePath('/[locale]/admin', 'layout');
      return 'Profil modifié';
    }
    await prisma.setting.create({
      data: { key: 'profil:' + p.data.nom.toLowerCase(), value: p.data },
    });
    await prisma.auditLog.create({ data: { ...journal, action: 'PROFIL_CREE' } });
  } catch {
    return 'Création impossible. Vérifiez que ce nom est disponible.';
  }
  revalidatePath('/[locale]/admin/utilisateurs', 'page');
  return 'Profil créé';
}

export async function publierEvenement(_: string, form: FormData) {
  const role = await verifierRole(ROLES_SUPERVISION, 'evenement');
  if (!role.autorise) return 'Accès refusé';
  const texte = String(form.get('texte') ?? '').trim();
  if (texte.length > 240) return 'Message trop long';
  const key = 'accueil:annonce';
  const value = { texte, date: Date.now() };
  try {
    await prisma.$transaction([
      prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } }),
      prisma.auditLog.create({
        data: {
          userId: role.acteur.id,
          entity: 'Annonce',
          action: texte ? 'ANNONCE_PUBLIEE' : 'ANNONCE_RETIREE',
          diff: value,
        },
      }),
    ]);
  } catch {
    return 'Publication impossible';
  }
  return texte ? 'Événement publié' : 'Événement retiré';
}

export async function supprimerProfil(_: string, f: FormData) {
  const role = await verifierRole(ROLES_SUPERVISION);
  if (!role.autorise) return 'Accès refusé';
  const key = 'profil:' + String(f.get('nom')).toLowerCase();
  const result = await prisma.$transaction(
    async (tx) => {
      const row = await tx.setting.findUnique({ where: { key } });
      if (!row) return 'Profil introuvable';
      const profil = modele.parse(row.value);
      if (!role.acteur.roles.includes('SUPER_ADMIN') && !profil.actions.every(standard))
        return 'Accès refusé';
      if (
        await tx.setting.count({
          where: { key: { startsWith: 'agent:' }, value: { path: ['nom'], equals: profil.nom } },
        })
      )
        return 'Réaffectez les agents avant de supprimer ce profil.';
      await tx.setting.delete({ where: { key } });
      await tx.auditLog.create({
        data: {
          userId: role.acteur.id,
          entity: 'Profil',
          entityId: profil.nom,
          action: 'PROFIL_SUPPRIME',
        },
      });
      return 'Profil supprimé';
    },
    { isolationLevel: 'Serializable' },
  );
  revalidatePath('/[locale]/admin/utilisateurs', 'page');
  return result;
}
