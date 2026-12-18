import { getTranslations } from 'next-intl/server';
import { MapPinned, TrendingUp } from 'lucide-react';
import geo from '@/features/map/geometries.json';
import type { bilanVentes } from '@/features/admin/tableau-de-bord';
import { formatFcfa } from '@/lib/money';

type Bilan = Awaited<ReturnType<typeof bilanVentes>>;

function cle(nom: string) {
  return nom
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

/** Courbe des ventes et carte des régions ; les chiffres sont chargés par la page. */
export async function Bilan({ jours, carte }: Pick<Bilan, 'jours' | 'carte'>) {
  const t = await getTranslations('bilan');
  const total = jours.reduce((somme, j) => somme + j.ca, 0);
  const max = Math.max(1, ...jours.map((j) => j.ca));
  const meilleur = jours.reduce((a, b) => (b.ca > a.ca ? b : a), jours[0]);
  const date = (d: Date) => d.toISOString().slice(5, 10).split('-').reverse().join('/');
  const x = (i: number) => 8 + (i * 284) / Math.max(1, jours.length - 1);
  const y = (ca: number) => 108 - (96 * ca) / max;
  const ligne = jours.map((j, i) => `${x(i)},${y(j.ca)}`).join(' ');
  const aire = `M${x(0)},108 L${ligne.replaceAll(' ', ' L')} L${x(jours.length - 1)},108 Z`;
  const regionsVendues = carte.filter((r) => r.ca > 0);
  const maxRegion = carte[0]?.ca || 1;

  return (
    <section className="mt-9 grid gap-4 lg:grid-cols-2">
      <div className="bilanCarte min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="titreSection titreSection--admin">
            <TrendingUp aria-hidden />
            {t('ventesPeriode')}
          </h2>
          <p className="text-right">
            <span className="block text-xs text-muted-foreground">{t('total')}</span>
            <span className="font-display text-xl font-extrabold tabular-nums">
              {formatFcfa(total)}
            </span>
          </p>
        </div>
        {total ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {t('meilleurJour', { date: date(meilleur.date), montant: formatFcfa(meilleur.ca) })}
          </p>
        ) : null}
        <svg
          role="img"
          aria-label={t('ventesPeriode')}
          viewBox="0 0 300 120"
          className="courbeVentes mt-4 w-full text-primary"
        >
          <defs>
            <linearGradient id="aireVentes" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity=".28" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[12, 60, 108].map((ligneY) => (
            <path
              key={ligneY}
              d={'M0 ' + ligneY + 'h300'}
              stroke="currentColor"
              opacity=".12"
              strokeDasharray={ligneY === 108 ? undefined : '3 4'}
            />
          ))}
          {total ? <path d={aire} fill="url(#aireVentes)" /> : null}
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={ligne}
          />
          {jours.map((j, i) => (
            <circle
              key={i}
              cx={x(i)}
              cy={y(j.ca)}
              r={j === meilleur && total ? 4.5 : 3}
              fill={j === meilleur && total ? 'currentColor' : 'var(--background)'}
              stroke="currentColor"
              strokeWidth="2"
            >
              <title>{date(j.date) + ' · ' + formatFcfa(j.ca)}</title>
            </circle>
          ))}
        </svg>
        <div className="mt-1 flex justify-between text-xs text-muted-foreground tabular-nums">
          {[...new Set([0, Math.floor(jours.length / 2), jours.length - 1])].map((i) => (
            <span key={i}>{date(jours[i].date)}</span>
          ))}
        </div>
        {!total ? <p className="bilanVide">{t('aucuneVente')}</p> : null}
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold">{t('detail')}</summary>
          <div className="mt-2 max-h-64 overflow-y-auto">
            {jours.map((j) => (
              <p
                key={date(j.date)}
                className="flex justify-between border-b border-border py-1.5 text-sm tabular-nums last:border-0"
              >
                {date(j.date)}
                <span>{formatFcfa(j.ca)}</span>
              </p>
            ))}
          </div>
        </details>
      </div>

      <div className="bilanCarte min-w-0">
        <h2 className="titreSection titreSection--admin">
          <MapPinned aria-hidden />
          {t('regionsPeriode')}
        </h2>
        <svg
          role="img"
          aria-label={t('regionsPeriode')}
          viewBox={geo.viewBox.join(' ')}
          className="mx-auto mt-4 max-h-60 w-full text-primary"
        >
          {geo.features
            .filter((f) => f.level === 1)
            .map((f) => {
              const ca = carte.find((r) => cle(r.name) === cle(f.name))?.ca ?? 0;
              return (
                <path
                  key={f.code}
                  d={f.d}
                  fill="currentColor"
                  fillOpacity={0.08 + (0.85 * ca) / maxRegion}
                  stroke="var(--background)"
                  strokeWidth="1.5"
                >
                  <title>{f.name + ' · ' + formatFcfa(ca)}</title>
                </path>
              );
            })}
        </svg>
        {regionsVendues.length ? (
          <ol className="mt-4 grid gap-2">
            {regionsVendues.map((r) => (
              <li key={r.id} className="barreRegion">
                <span className="flex justify-between gap-3 text-sm">
                  <span className="font-semibold">{r.name}</span>
                  <span className="tabular-nums">{formatFcfa(r.ca)}</span>
                </span>
                <span aria-hidden className="barreRegion__piste">
                  <span style={{ transform: `scaleX(${r.ca / maxRegion})` }} />
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="bilanVide">{t('aucuneVenteRegion')}</p>
        )}
      </div>
    </section>
  );
}
