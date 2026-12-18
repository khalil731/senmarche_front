import { ArrowUpRight, ChartNoAxesCombined, TriangleAlert, type LucideIcon } from 'lucide-react';
import { Link } from '@/i18n/navigation';

/**
 * Un chiffre du tableau de bord (tâche 3.2).
 *
 * `alerte` change la couleur du liseré et de l'icône, mais la couleur ne porte
 * jamais seule l'information (règle n° 7) : `mention` l'écrit en toutes lettres
 * (« À traiter »), et le libellé et le nombre la disent déjà.
 */
export function CarteChiffre({
  libelle,
  valeur,
  lien,
  icone: Icone = ChartNoAxesCombined,
  alerte = false,
  mention,
  vedette = false,
}: {
  libelle: string;
  valeur: string;
  lien?: string;
  icone?: LucideIcon;
  alerte?: boolean;
  mention?: string;
  vedette?: boolean;
}) {
  const contenu = (
    <>
      <span className="indicator">
        {alerte ? <TriangleAlert aria-hidden size={18} /> : <Icone aria-hidden size={18} />}
      </span>
      <span className="libelle flex items-center gap-1 text-sm">
        {libelle}
        {lien ? <ArrowUpRight aria-hidden size={14} className="shrink-0" /> : null}
      </span>
      <span className="mt-1 block font-display text-xl font-extrabold break-words tabular-nums sm:text-2xl">
        {valeur}
      </span>
      {mention ? <span className="mention">{mention}</span> : null}
    </>
  );

  return (
    <li
      className="stat min-w-0 rounded-card border border-border bg-background p-3 sm:p-4"
      data-alerte={alerte ? '' : undefined}
      data-vedette={vedette ? '' : undefined}
    >
      {lien ? (
        <Link
          href={lien}
          className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {contenu}
        </Link>
      ) : (
        contenu
      )}
    </li>
  );
}
