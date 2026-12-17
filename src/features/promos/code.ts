/**
 * Validité d'un code promo et réduction associée (tâche 3.9).
 *
 * Règles pures : le panier les applique, l'admin les explique, les tests les
 * vérifient. La réduction est **entière** et ne dépasse jamais le sous-total —
 * un code ne paie pas la livraison et ne rend pas d'argent.
 */

export type CodePromo = {
  code: string;
  percentOff: number | null;
  amountOff: number | null;
  minOrder: number;
  maxUses: number | null;
  usedCount: number;
  tierOnly: string | null;
  userId: string | null;
  startsAt: Date;
  endsAt: Date;
  active: boolean;
};

export type RefusPromo =
  | 'inconnu'
  | 'inactif'
  | 'pas-encore'
  | 'expire'
  | 'epuise'
  | 'minimum'
  | 'reserve-niveau'
  | 'reserve-client'
  | 'sans-effet';

export function evaluerCodePromo(
  promo: CodePromo | null,
  contexte: { subtotal: number; userId: string; niveau: string; maintenant?: Date },
): { ok: true; reduction: number } | { ok: false; raison: RefusPromo } {
  if (!promo) return { ok: false, raison: 'inconnu' };
  if (!promo.active) return { ok: false, raison: 'inactif' };

  const maintenant = contexte.maintenant ?? new Date();
  if (maintenant < promo.startsAt) return { ok: false, raison: 'pas-encore' };
  if (maintenant > promo.endsAt) return { ok: false, raison: 'expire' };
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
    return { ok: false, raison: 'epuise' };
  }
  if (contexte.subtotal < promo.minOrder) return { ok: false, raison: 'minimum' };
  if (promo.tierOnly && promo.tierOnly !== contexte.niveau) {
    return { ok: false, raison: 'reserve-niveau' };
  }
  if (promo.userId && promo.userId !== contexte.userId) {
    return { ok: false, raison: 'reserve-client' };
  }

  const parPourcentage =
    promo.percentOff !== null ? Math.floor((contexte.subtotal * promo.percentOff) / 100) : 0;
  const parMontant = promo.amountOff ?? 0;
  const reduction = Math.min(Math.max(parPourcentage, parMontant), contexte.subtotal);
  if (reduction <= 0) return { ok: false, raison: 'sans-effet' };

  return { ok: true, reduction };
}

/** Normalise un code saisi au clavier : majuscules, sans espaces. */
export function normaliserCodePromo(saisie: string): string {
  return saisie.trim().toUpperCase().replace(/\s+/g, '').slice(0, 32);
}
