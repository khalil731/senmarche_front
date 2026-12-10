import { Link } from '@/i18n/navigation';

import { getTranslations } from 'next-intl/server';

type Bloc = { titre: string; texte: string };
type Question = { question: string; reponse: string };

/** Présente le fonctionnement du dépôt-vente avant le formulaire d'inscription. */
export async function PageDevenirPartenaire() {
  const t = await getTranslations('devenirPartenaire');
  const avantages = t.raw('avantages') as Bloc[];
  const etapes = t.raw('etapes') as Bloc[];
  const faq = t.raw('faq') as Question[];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-14">
      <header className="rounded-card bg-primary p-6 text-primary-foreground sm:p-10">
        <p className="text-sm font-bold">{t('surtitre')}</p>
        <h1 className="mt-2 max-w-3xl font-display text-3xl font-extrabold sm:text-5xl">
          {t('titre')}
        </h1>
        <p className="mt-4 max-w-2xl leading-relaxed">{t('intro')}</p>
        <Link
          href="/devenir-partenaire/demande"
          className="touch-48 mt-6 inline-flex items-center justify-center rounded-pill bg-background px-6 font-bold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
        >
          {t('action')}
        </Link>
      </header>

      <section aria-labelledby="partenaires-modele" className="mt-10">
        <h2 id="partenaires-modele" className="font-display text-2xl font-extrabold sm:text-3xl">
          {t('modeleTitre')}
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">{t('modeleTexte')}</p>
      </section>

      <section aria-labelledby="partenaires-avantages" className="mt-10">
        <h2 id="partenaires-avantages" className="font-display text-2xl font-extrabold sm:text-3xl">
          {t('avantagesTitre')}
        </h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {avantages.map((bloc) => (
            <article key={bloc.titre} className="rounded-card border border-border bg-background p-5">
              <h3 className="font-display text-lg font-bold">{bloc.titre}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{bloc.texte}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="partenaires-etapes" className="mt-10">
        <h2 id="partenaires-etapes" className="font-display text-2xl font-extrabold sm:text-3xl">
          {t('etapesTitre')}
        </h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {etapes.map((etape, index) => (
            <li key={etape.titre} className="rounded-card border border-border bg-soft p-5">
              <span className="flex size-9 items-center justify-center rounded-pill bg-primary font-bold text-primary-foreground">
                {index + 1}
              </span>
              <h3 className="mt-3 font-display text-lg font-bold">{etape.titre}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{etape.texte}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="partenaires-contrat" className="mt-10 rounded-card border border-border bg-background p-5 sm:p-7">
        <h2 id="partenaires-contrat" className="font-display text-2xl font-extrabold">
          {t('contratTitre')}
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">
          {(t.raw('contratPoints') as string[]).map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t('contratNote')}</p>
      </section>

      <section aria-labelledby="partenaires-faq" className="mt-10">
        <h2 id="partenaires-faq" className="font-display text-2xl font-extrabold sm:text-3xl">
          {t('faqTitre')}
        </h2>
        <div className="mt-4 space-y-3">
          {faq.map((item) => (
            <details key={item.question} className="group rounded-card border border-border bg-background p-5">
              <summary className="cursor-pointer font-semibold marker:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                {item.question}
              </summary>
              <p className="mt-3 leading-relaxed text-muted-foreground">{item.reponse}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="mt-10 text-center">
        <Link
          href="/devenir-partenaire/demande"
          className="touch-48 inline-flex items-center justify-center rounded-pill bg-primary px-6 font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('action')}
        </Link>
      </div>
    </div>
  );
}
