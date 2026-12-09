import { Suspense } from 'react';

import { getTranslations } from 'next-intl/server';

import { EtatBase, EtatBaseSquelette } from '@/components/dev/EtatBase';
import { site } from '@/config/site';
import { formatFcfa } from '@/lib/money';

/**
 * Page de vérification du sprint 0 : les 4 thèmes + une lecture en base.
 * La vraie page d'accueil (hero animé, sélecteur d'univers, carrousels)
 * arrive en tâche 1.2.
 */
export default async function PageAccueil() {
  const t = await getTranslations('accueil');
  const tt = await getTranslations('themes');
  const tv = await getTranslations('verification');

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <section
        className="rounded-card shadow-theme px-6 py-10 text-white sm:px-10 sm:py-14"
        style={{ background: 'var(--hero-gradient)' }}
      >
        <p className="text-sm font-semibold tracking-wide uppercase opacity-90">
          {t('salutation')}
        </p>
        <h1 className="font-display mt-2 text-4xl font-extrabold sm:text-6xl">{t('titre')}</h1>
        <p className="font-display mt-1 text-xl font-semibold sm:text-2xl">{t('promesse')}</p>
        <p className="mt-4 max-w-prose text-sm opacity-95 sm:text-base">{t('accroche')}</p>
        <p className="mt-6 inline-block rounded-pill bg-white/20 px-4 py-2 text-xs font-semibold">
          {t('etape')}
        </p>
      </section>

      <section className="mt-10" aria-labelledby="titre-themes">
        <h2 id="titre-themes" className="font-display text-2xl font-bold">
          {tt('titre')}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{tt('description')}</p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <ApercuTheme univers="marche" genre="x" titre={tt('marche')} />
          <ApercuTheme univers="beaute" genre="x" titre={tt('beauteNeutre')} />
          <ApercuTheme univers="beaute" genre="f" titre={tt('beauteFemme')} />
          <ApercuTheme univers="beaute" genre="m" titre={tt('beauteHomme')} />
        </div>
      </section>

      <section className="mt-10" aria-labelledby="titre-base">
        <h2 id="titre-base" className="font-display text-2xl font-bold">
          {tv('titre')}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{tv('description')}</p>

        <div className="mt-5">
          <Suspense fallback={<EtatBaseSquelette />}>
            <EtatBase />
          </Suspense>
        </div>
      </section>

      <footer className="mt-10 text-xs text-muted-foreground">
        {site.nom} · {site.promesse}
      </footer>
    </main>
  );
}

/**
 * Les sélecteurs de `tokens.css` ciblent les attributs, pas uniquement `<html>` :
 * poser `data-universe` / `data-gender` sur un conteneur suffit à rebasculer
 * toutes les variables de thème à l'intérieur. C'est ce qui permet de montrer
 * les 4 thèmes côte à côte sur un même écran.
 */
async function ApercuTheme({
  univers,
  genre,
  titre,
}: {
  univers: 'marche' | 'beaute';
  genre: 'f' | 'm' | 'x';
  titre: string;
}) {
  const tt = await getTranslations('themes');

  return (
    <article
      data-universe={univers}
      data-gender={genre}
      className="rounded-card border border-border bg-soft p-5"
    >
      <h3 className="font-display text-lg font-bold text-primary">{titre}</h3>
      <p className="mt-1 font-mono text-xs text-muted-foreground">
        data-universe=&quot;{univers}&quot; data-gender=&quot;{genre}&quot;
      </p>

      <div className="mt-4 flex gap-2" aria-hidden>
        <span className="h-10 w-10 rounded-full bg-primary" />
        <span className="h-10 w-10 rounded-full bg-secondary" />
        <span className="h-10 w-10 rounded-full bg-accent" />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-sm">
          <span className="block text-xs text-muted-foreground">{tt('exemplePrix')}</span>
          <span className="font-display text-xl font-extrabold">{formatFcfa(1500)}</span>
        </span>
        {/* Règle n° 7 : cible de touche ≥ 48 px. */}
        <button
          type="button"
          className="touch-48 rounded-pill bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          {tt('exempleAction')}
        </button>
      </div>
    </article>
  );
}
