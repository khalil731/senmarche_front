'use server';

import {
  demandePartenaireSchema,
  slugPartenaire,
  type TypePartenaire,
} from '@/features/partners/demande';
import { prisma } from '@/lib/prisma';

export type ResultatDemandePartenaire =
  | { success: true; etat: 'enregistree' | 'deja-enregistree' }
  | { success: false; reason: 'invalid' | 'indisponible' };

/** Dossiers déjà ouverts : une deuxième demande du même numéro ne crée rien. */
const STATUTS_EN_COURS = [
  'BROUILLON',
  'EN_ATTENTE_VALIDATION',
  'COMPLEMENT_DEMANDE',
  'VALIDE',
] as const;

/**
 * Plafond horaire des demandes venues du formulaire public.
 *
 * Le formulaire n'a pas d'OTP (il arriverait avec la tâche 3.15, suspendue) :
 * rien ne prouve que le numéro saisi appartient à la personne. Deux garde-fous
 * tiennent donc lieu de porte : une seule demande par numéro tant qu'un dossier
 * est ouvert, et ce plafond global, qui borne ce qu'un robot peut créer en une
 * heure. À remplacer par un OTP le jour où l'inscription assistée est tranchée.
 */
const MAX_DEMANDES_PAR_HEURE = 30;

export async function envoyerDemandePartenaire(
  input: unknown,
): Promise<ResultatDemandePartenaire> {
  const saisie = demandePartenaireSchema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };
  const { type, nom, telephone, lieu, message } = saisie.data;

  try {
    const existant = await prisma.partner.findFirst({
      where: { phone: telephone, status: { in: [...STATUTS_EN_COURS] } },
      select: { id: true },
    });
    if (existant) return { success: true, etat: 'deja-enregistree' };

    const recentes = await prisma.partner.count({
      where: {
        source: 'AUTO_INSCRIPTION',
        createdAt: { gte: new Date(Date.now() - 3_600_000) },
      },
    });
    if (recentes >= MAX_DEMANDES_PAR_HEURE) return { success: false, reason: 'indisponible' };

    await creerDossier({ type, nom, telephone, lieu, message });
    return { success: true, etat: 'enregistree' };
  } catch (erreur) {
    console.error('[partenaires] demande non enregistrée', erreur);
    return { success: false, reason: 'indisponible' };
  }
}

/** Crée le dossier en évitant la collision de `slug`, qui est unique. */
async function creerDossier(donnees: {
  type: TypePartenaire;
  nom: string;
  telephone: string;
  lieu?: string;
  message?: string;
}) {
  const base = slugPartenaire(donnees.nom);
  for (let essai = 0; essai < 5; essai += 1) {
    const slug = essai === 0 ? base : `${base}-${essai + 1}`;
    const pris = await prisma.partner.findUnique({ where: { slug }, select: { id: true } });
    if (pris) continue;
    return prisma.partner.create({
      data: {
        slug,
        type: donnees.type,
        name: donnees.nom,
        phone: donnees.telephone,
        market: donnees.lieu || null,
        story: donnees.message || null,
        // Dossier à instruire : aucun produit de ce vendeur ne peut être publié
        // tant qu'un gestionnaire ne l'a pas passé à VALIDE (règle n° 13).
        status: 'EN_ATTENTE_VALIDATION',
        source: 'AUTO_INSCRIPTION',
        submittedAt: new Date(),
      },
      select: { id: true },
    });
  }
  throw new Error('Impossible de produire un slug libre');
}
