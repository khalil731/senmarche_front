import Link from 'next/link';

import { Handshake } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { LogoSenMarche } from '@/components/layout/LogoSenMarche';
import { site } from '@/config/site';
import { liensPiedDePage } from '@/features/navigation/liens';

/**
 * Pied de page.
 *
 * Il porte l'appel aux vendeuses et aux GIE : c'est de là que part
 * l'inscription en ligne d'un partenaire (cahier des charges § 4 bis, voie A).
 * Les pages légales arrivent en tâche 1.9, la page « Devenir partenaire » en
 * tâche 1.11.
 */
export async function PiedDePage() {
  const t = await getTranslations('piedDePage');
  const tn = await getTranslations('navigation');

  return (
    <footer className="mt-12 border-t border-border bg-soft">
      <div className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:px-6">
        <div className="rounded-card border border-border bg-background p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
              <Handshake aria-hidden className="size-6 text-primary" />
              {t('partenaireTitre')}
            </h2>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">{t('partenaireTexte')}</p>
          </div>
          <Link
            href="/devenir-partenaire"
            className="touch-48 mt-4 inline-flex items-center justify-center rounded-pill bg-primary px-5 font-semibold text-primary-foreground sm:mt-0 sm:shrink-0"
          >
            {t('partenaireAction')}
          </Link>
        </div>

        <nav aria-label={t('titreLiens')} className="mt-8">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {liensPiedDePage.map((lien) => (
              <li key={lien.href}>
                <Link
                  href={lien.href}
                  className="inline-flex min-h-11 items-center font-medium text-muted-foreground hover:text-primary"
                >
                  {t(lien.cle)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-8 flex items-center gap-3 border-t border-border pt-6">
          <LogoSenMarche className="size-8 shrink-0" />
          <p className="text-xs text-muted-foreground">
            {tn('nomApp')} · {site.promesse} — {t('paiement')}
          </p>
        </div>
      </div>
    </footer>
  );
}
