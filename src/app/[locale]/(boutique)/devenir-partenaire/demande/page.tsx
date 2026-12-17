import { getTranslations } from 'next-intl/server';

import { FormulaireDemandePartenaire } from '@/components/partners/FormulaireDemandePartenaire';

export default async function PageDemandePartenaire() {
  const t = await getTranslations('demandePartenaire');

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-14">
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{t('titre')}</h1>
      <p className="mt-3 max-w-prose leading-relaxed text-muted-foreground">{t('intro')}</p>
      <p className="mt-4 rounded-card bg-soft p-4 text-sm leading-relaxed text-muted-foreground">
        {t('suite')}
      </p>
      <div className="mt-7">
        <FormulaireDemandePartenaire />
      </div>
    </div>
  );
}
