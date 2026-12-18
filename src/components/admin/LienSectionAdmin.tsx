'use client';

import { useEffect, useRef, type ReactNode } from 'react';

import { usePathname } from '@/i18n/navigation';

/**
 * Lien d'une section du dashboard, marqué actif (`aria-current="page"`) quand
 * la page affichée est la section ou l'une de ses sous-pages
 * (`/admin/commandes/…` garde « Commandes » actif). Le tableau de bord
 * (`/admin`) n'est actif que sur lui-même.
 *
 * Sur téléphone, la barre défile horizontalement : le lien actif y est
 * ramené dans le champ de vision au chargement.
 */
export function LienSectionAdmin({
  href,
  cible,
  className,
  children,
}: {
  /** Adresse complète, langue comprise. */
  href: string;
  /** Chemin de la section sans la langue, tel que dans `SECTIONS_ADMIN`. */
  cible: string;
  className?: string;
  children: ReactNode;
}) {
  const chemin = usePathname();
  const actif = chemin === cible || (cible !== '/admin' && chemin.startsWith(cible + '/'));
  const lien = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!actif || !lien.current) return;
    if (window.matchMedia('(min-width: 768px)').matches) return;
    lien.current.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [actif]);

  return (
    <a ref={lien} href={href} aria-current={actif ? 'page' : undefined} className={className}>
      {children}
    </a>
  );
}
