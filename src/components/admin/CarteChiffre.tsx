import { Link } from '@/i18n/navigation';

/**
 * Un chiffre du tableau de bord (tâche 3.2).
 *
 * `alerte` n'est qu'une bordure : la couleur ne porte jamais seule
 * l'information (règle n° 7) — le libellé et le nombre la disent déjà.
 */
export function CarteChiffre({
  libelle,
  valeur,
  lien,
  alerte = false,
}: {
  libelle: string;
  valeur: string;
  lien?: string;
  alerte?: boolean;
}) {
  const contenu = (
    <>
      <span className="block text-sm text-muted-foreground">{libelle}</span>
      <span className="mt-1 block font-display text-2xl font-extrabold tabular-nums">{valeur}</span>
    </>
  );

  return (
    <li
      className={`rounded-card border bg-background p-4 ${alerte ? 'border-primary' : 'border-border'}`}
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
