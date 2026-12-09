import { CookingPot, House, ShoppingBasket, Sparkles, User } from 'lucide-react';

import type { LienNavigation } from '@/features/navigation/liens';

/**
 * Pictogrammes de la navigation. Règle n° 7 de CLAUDE.md : une action n'est
 * jamais une icône seule — elles sont toujours accompagnées de leur libellé,
 * donc elles restent `aria-hidden` et ne portent pas de texte alternatif.
 */
const ICONES = {
  accueil: House,
  marche: ShoppingBasket,
  cuisine: CookingPot,
  beaute: Sparkles,
  compte: User,
} as const satisfies Record<LienNavigation['icone'], unknown>;

export function IconeNavigation({
  nom,
  className,
}: {
  nom: LienNavigation['icone'];
  className?: string;
}) {
  const Icone = ICONES[nom];
  return <Icone aria-hidden className={className} strokeWidth={2.2} />;
}
