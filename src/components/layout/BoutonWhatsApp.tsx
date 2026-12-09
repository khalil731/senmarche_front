import { MessageCircle } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { site } from '@/config/site';

/**
 * Aide WhatsApp flottante (cahier des charges § 9.8).
 *
 * Au Sénégal, WhatsApp est le canal d'assistance naturel : il doit être
 * atteignable depuis n'importe quel écran. Rendu seulement si le numéro est
 * configuré — un bouton d'aide qui ouvre une conversation vide est pire que
 * pas de bouton.
 *
 * Placé au-dessus de la barre basse sur téléphone pour ne pas masquer un
 * onglet de navigation.
 */
export async function BoutonWhatsApp() {
  const t = await getTranslations('navigation');
  const numero = site.whatsapp.replace(/[^\d]/g, '');

  if (!numero) return null;

  return (
    <a
      href={`https://wa.me/${numero}?text=${encodeURIComponent(t('whatsappMessage'))}`}
      target="_blank"
      rel="noopener noreferrer"
      className="shadow-theme touch-48 fixed right-4 bottom-[calc(72px+env(safe-area-inset-bottom))] z-50 flex items-center gap-2 rounded-pill bg-primary px-4 font-semibold text-primary-foreground md:bottom-6"
    >
      <MessageCircle aria-hidden className="size-6" strokeWidth={2.2} />
      <span className="sr-only sm:not-sr-only">{t('aide')}</span>
    </a>
  );
}
