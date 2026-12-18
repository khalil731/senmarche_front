import {
  Ban,
  Camera,
  CookingPot,
  Gift,
  MapPin,
  Smartphone,
  Store,
  TimerReset,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';

const ELEMENTS = [
  { cle: 'local', Icone: Store },
  { cle: 'dakar', Icone: MapPin },
  { cle: 'paiement', Icone: Smartphone },
  { cle: 'minimum', Icone: Ban },
  { cle: 'cuisine', Icone: CookingPot },
  { cle: 'annulation', Icone: TimerReset },
  { cle: 'reclamation', Icone: Camera },
  { cle: 'teranga', Icone: Gift },
] as const;

/**
 * Bandeau des engagements qui défile en continu.
 *
 * La liste est écrite une fois pour les lecteurs d'écran ; la copie qui
 * permet la boucle sans couture est `aria-hidden` et ne s'affiche que si le
 * mouvement est autorisé. Sans mouvement, les éléments se rangent sur
 * plusieurs lignes, immobiles. Le défilement s'arrête au survol.
 */
export async function BandeauDefilant() {
  const t = await getTranslations('accueil.defile');

  const element = (cle: (typeof ELEMENTS)[number]['cle'], Icone: (typeof ELEMENTS)[number]['Icone']) => (
    <>
      <Icone aria-hidden className="size-5 shrink-0 text-primary" strokeWidth={2.2} />
      <span>{t(cle)}</span>
      <span aria-hidden className="ml-6 size-1.5 rounded-pill bg-secondary" />
    </>
  );

  return (
    <section aria-label={t('titre')} className="defile mt-6 overflow-hidden py-3 sm:mt-8">
      <div className="defile-piste" style={{ '--duree': '45s' } as React.CSSProperties}>
        {[false, true].map((copie) => (
          <ul key={String(copie)} className={copie ? 'defile-groupe defile-copie' : 'defile-groupe'} aria-hidden={copie || undefined}>
            {ELEMENTS.map(({ cle, Icone }) => (
              <li
                key={cle}
                className="inline-flex shrink-0 items-center gap-2 text-sm font-bold whitespace-nowrap sm:text-base"
              >
                {element(cle, Icone)}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
