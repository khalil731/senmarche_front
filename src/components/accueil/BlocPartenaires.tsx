import Image from 'next/image';
import { Link } from '@/i18n/navigation';
import { getTranslations } from 'next-intl/server';
import { listerPartenairesPublics } from '@/features/partners/public';

export async function BlocPartenaires() {
  const [partenaires, t, types] = await Promise.all([
    listerPartenairesPublics(),
    getTranslations('partenaires'),
    getTranslations('partenaires.types'),
  ]);
  if (!partenaires.length) return null;

  return (
    <section className="mt-12" aria-labelledby="partenaires-titre">
      <div className="mb-5">
        <h2 id="partenaires-titre" className="font-display text-2xl font-extrabold sm:text-3xl">{t('annuaireTitre')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('annuaireIntro')}</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {partenaires.map((partenaire) => (
          <li key={partenaire.id}>
            <Link href={`/partenaire/${partenaire.slug}`} className="flex h-full items-center gap-4 rounded-card border border-border bg-background p-4 transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              {partenaire.photo ? <Image src={partenaire.photo} alt="" width={64} height={64} unoptimized className="size-16 rounded-card object-cover" /> : <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-card bg-soft font-display text-2xl font-extrabold text-primary">{partenaire.name.slice(0,1).toLocaleUpperCase()}</span>}
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-primary">{types(partenaire.type)}{partenaire.market ? ` · ${partenaire.market}` : ''}</span>
                <span className="mt-1 block font-display text-lg font-bold">{partenaire.name}</span>
                {partenaire.story ? <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{partenaire.story}</span> : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
