import { getTranslations } from 'next-intl/server';

type PageJuridique = 'cgv' | 'confidentialite' | 'livraison' | 'remboursement' | 'aide';

type Section = { titre: string; paragraphes: string[] };

/** Présentation commune des informations contractuelles et de la FAQ. */
export async function PageLegale({ page }: { page: PageJuridique }) {
  const t = await getTranslations(`legal.${page}`);
  const sections = t.raw('sections') as Section[];

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-sm font-bold text-primary">Sen Marché</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
        {t('titre')}
      </h1>
      <p className="mt-4 max-w-prose leading-relaxed text-muted-foreground">{t('intro')}</p>
      <div className="mt-8 space-y-4">
        {sections.map((section) => (
          <section
            key={section.titre}
            className="rounded-card border border-border bg-background p-5 sm:p-6"
          >
            <h2 className="font-display text-xl font-bold">{section.titre}</h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {section.paragraphes.map((paragraphe) => (
                <p key={paragraphe}>{paragraphe}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">{t('miseAJour')}</p>
    </article>
  );
}
