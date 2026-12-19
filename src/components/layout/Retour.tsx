'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { Bell, CheckCircle2, CircleAlert, CircleUserRound, Info, Store, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { BoutonDeconnexion } from '@/components/auth/BoutonDeconnexion';
import {
  CLE_ANNONCE,
  EVENEMENT_NOTIFICATION,
  type AnnonceDifferee,
  type Notification,
  type Ton,
} from '@/components/layout/annonces';
import { libelles } from '@/features/admin/permissions';
import type { espace } from '@/features/auth/espace';
import { Link, usePathname } from '@/i18n/navigation';

type Toast = Required<Pick<Notification, 'texte' | 'ton'>> & { id: number; titre: string };

const DUREE_MS = 4800;
const MAX_TOASTS = 3;

/**
 * Barre de session (connecté), annonce de l'administratrice, et
 * notifications temporaires de toute l'application.
 *
 * - La barre ne s'affiche que pour une personne connectée : son espace, les
 *   annonces, la déconnexion (qui demande confirmation).
 * - La fenêtre d'annonce s'ouvre d'elle-même une fois par session **seulement
 *   si l'administratrice a publié une annonce** ; sinon la connexion est
 *   saluée par une notification temporaire, moins envahissante.
 * - Les notifications : celles annoncées avant un rechargement (connexion,
 *   déconnexion), celles envoyées par `notifier()`, et tout message
 *   `role="alert"` ou `role="status"` qui apparaît dans la page.
 */
export function Retour({ user }: { user: Awaited<ReturnType<typeof espace>> }) {
  const t = useTranslations('session');
  const chemin = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const compteur = useRef(0);

  const fermer = useCallback((id: number) => {
    setToasts((liste) => liste.filter((toast) => toast.id !== id));
  }, []);

  const montrer = useCallback(
    (notification: Notification) => {
      const texte = notification.texte.trim();
      if (!texte) return;
      const ton: Ton = notification.ton ?? 'succes';
      const titre =
        notification.titre ??
        (ton === 'erreur' ? t('erreurTitre') : ton === 'info' ? t('infoTitre') : t('succesTitre'));
      const id = ++compteur.current;
      setToasts((liste) => {
        // Le même message deux fois de suite n'apporte rien.
        if (liste.some((toast) => toast.texte === texte)) return liste;
        return [...liste, { id, titre, texte, ton }].slice(-MAX_TOASTS);
      });
      window.setTimeout(() => fermer(id), DUREE_MS);
    },
    [fermer, t],
  );

  // Thème selon le genre + annonce de l'administratrice, une fois par session.
  useEffect(() => {
    document.documentElement.dataset.gender = user?.genre.toLowerCase() ?? 'x';
    if (!user?.annonce?.texte) return;
    const cle = `accueil:${user.annonce.date}:${user.id}`;
    if (['/', user.lien, '/compte'].includes(chemin) && !sessionStorage.getItem(cle)) {
      sessionStorage.setItem(cle, '1');
      dialog.current?.showModal();
    }
  }, [chemin, user]);

  // Notification différée (connexion, déconnexion) + écoute des suivantes.
  useEffect(() => {
    const brut = sessionStorage.getItem(CLE_ANNONCE);
    if (brut) {
      sessionStorage.removeItem(CLE_ANNONCE);
      let annonce: AnnonceDifferee | null = null;
      try {
        annonce = JSON.parse(brut) as AnnonceDifferee;
      } catch {
        annonce = null;
      }
      const differee =
        annonce?.cle === 'connexion'
          ? {
              titre: t('connexionTitre'),
              texte: annonce.nom
                ? t('connexionTexte', { nom: annonce.nom })
                : t('connexionTexteSansNom'),
            }
          : annonce?.cle === 'deconnexion'
            ? { titre: t('deconnexionTitre'), texte: t('deconnexionTexte') }
            : null;
      if (differee) window.setTimeout(() => montrer(differee), 250);
    }

    const ecouter = (evenement: Event) => {
      const detail = (evenement as CustomEvent<Notification | string>).detail;
      montrer(typeof detail === 'string' ? { texte: detail } : detail);
    };
    window.addEventListener(EVENEMENT_NOTIFICATION, ecouter);

    const observateur = new MutationObserver((changements) => {
      for (const changement of changements) {
        for (const noeud of changement.addedNodes) {
          const element = noeud instanceof Element ? noeud : noeud.parentElement;
          const cible = element?.closest('[role="alert"],[role="status"]');
          if (!cible || cible.closest('[data-toasts]') || cible.classList.contains('sr-only'))
            continue;
          // innerText respecte les retours à la ligne entre les blocs :
          // « Commande annulée » + « Le remboursement… » ne se collent pas.
          const texte = ((cible as HTMLElement).innerText || cible.textContent || '')
            .replace(/\s*\n+\s*/g, ' · ')
            .trim();
          // « Envoi de la photo… » annonce un travail en cours, pas un résultat :
          // pas de toast « C'est fait » pour ça (le lecteur d'écran l'entend déjà).
          if (!texte || /(…|\.\.\.)$/.test(texte) || cible.hasAttribute('data-sans-toast'))
            continue;
          montrer({
            texte,
            // Un message en rouge reste une erreur, même posé en role="status".
            ton:
              cible.getAttribute('role') === 'alert' ||
              cible.matches('.text-piment, .text-red-600') ||
              cible.querySelector('.text-piment')
                ? 'erreur'
                : 'succes',
          });
        }
      }
    });
    observateur.observe(document.body, { childList: true, subtree: true });

    return () => {
      observateur.disconnect();
      window.removeEventListener(EVENEMENT_NOTIFICATION, ecouter);
    };
  }, [montrer, t]);

  const titre = user?.profil
    ? t('titreProfil', { profil: user.profil.nom })
    : user?.lien === '/admin'
      ? t('titreAdmin')
      : user?.lien === '/livreur'
        ? t('titreLivreur')
        : user?.lien.startsWith('/admin/')
          ? t('titreCatalogue')
          : t('titreClient');

  return (
    <>
      {user && (
        <aside className="sessionBar">
          <Link href="/" className="font-display font-bold">
            <Store size={20} aria-hidden /> Sen Marché
          </Link>
          <Link className="truncate" href={user.lien}>
            <CircleUserRound size={18} aria-hidden />
            <span className="truncate">
              {user.nom ? `${user.nom} · ` : ''}
              {user.lien === '/compte' ? t('monCompte') : t('monEspace')}
            </span>
          </Link>
          <button
            type="button"
            aria-label={t('notifications')}
            aria-controls="annonces-dialog"
            aria-haspopup="dialog"
            title={t('notifications')}
            onClick={() => dialog.current?.showModal()}
          >
            <Bell size={19} aria-hidden />
          </button>
          <BoutonDeconnexion vouvoiement={user.lien !== '/compte'} />
        </aside>
      )}

      <dialog id="annonces-dialog" className="event" ref={dialog} aria-labelledby="annonce-titre">
        <div className="eventPhoto" />
        <div className="p-6">
          <p className="text-sm font-bold text-primary">
            {user?.nom ? t('bienvenue', { nom: user.nom }) : t('bienvenueSansNom')}
          </p>
          {user?.annonce?.texte && (
            <p className="my-3 rounded-xl bg-soft p-3 wrap-anywhere">{user.annonce.texte}</p>
          )}
          <h2 id="annonce-titre" className="my-2 font-display text-2xl font-bold">
            {titre}
          </h2>
          <p className="text-muted-foreground">
            {user?.profil
              ? t('droits', { droits: user.profil.actions.map((a) => libelles[a]).join(', ') })
              : user?.lien === '/compte'
                ? t('texteClient')
                : t('texteEquipe')}
          </p>
          <Link
            href={user?.lien === '/compte' ? '/marche' : (user?.lien ?? '/')}
            onClick={() => dialog.current?.close()}
            className="touch-48 mt-5 inline-flex items-center rounded-pill bg-primary px-5 font-bold text-primary-foreground"
          >
            {t('continuer')}
          </Link>
          <Link
            href="/evenements"
            className="mt-4 block font-semibold text-primary"
            onClick={() => dialog.current?.close()}
          >
            {t('evenements')} →
          </Link>
          <button
            type="button"
            className="absolute top-3 right-3 flex size-12 items-center justify-center rounded-full bg-white text-black shadow"
            aria-label={t('fermer')}
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden />
          </button>
        </div>
      </dialog>

      <div data-toasts className="toasts" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => {
          const Icone =
            toast.ton === 'erreur' ? CircleAlert : toast.ton === 'info' ? Info : CheckCircle2;
          return (
            <div
              key={toast.id}
              role={toast.ton === 'erreur' ? 'alert' : 'status'}
              className="toast"
              data-ton={toast.ton}
              style={{ '--duree-toast': `${DUREE_MS}ms` } as React.CSSProperties}
            >
              <span className="toast-icone">
                <Icone aria-hidden className="size-5" strokeWidth={2.4} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display leading-tight font-bold">{toast.titre}</p>
                <p className="mt-0.5 text-sm leading-snug opacity-90">{toast.texte}</p>
              </div>
              <button
                type="button"
                className="toast-fermer"
                aria-label={t('fermer')}
                onClick={() => fermer(toast.id)}
              >
                <X aria-hidden className="size-4" />
              </button>
              <span aria-hidden="true" className="toast-barre" />
            </div>
          );
        })}
      </div>
    </>
  );
}
