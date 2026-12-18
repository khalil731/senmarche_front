'use client';
import { libelles } from '@/features/admin/permissions';
import { useEffect, useState, useRef } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import type { espace } from '@/features/auth/espace';
import { BoutonDeconnexion } from '../auth/BoutonDeconnexion';
import { Bell, X, Store, CircleUserRound } from 'lucide-react';

export function Retour({ user }: { user: Awaited<ReturnType<typeof espace>> }) {
  const chemin = usePathname();

  const [message, setMessage] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const u = user;
    document.documentElement.dataset.gender = u?.genre.toLowerCase() ?? 'x';
    const key =
      'accueil:' +
      u?.annonce?.date +
      ':' +
      u?.id +
      ':' +
      u?.profil?.nom +
      u?.profil?.actions.join();
    if (u && ['/', u.lien, '/compte'].includes(chemin) && !sessionStorage.getItem(key)) {
      dialog.current?.showModal();
      sessionStorage.setItem(key, '1');
    }
  }, [chemin, user]);
  useEffect(() => {
    let timer: number;
    function show(text: string) {
      if (!text.trim()) return;
      setMessage(text);
      clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(''), 4400);
    }
    const flash = sessionStorage.getItem('flash');
    if (flash) {
      sessionStorage.removeItem('flash');
      const id = window.setTimeout(() => show(flash), 0);
      timer = id;
    }
    const notify = (e: Event) => show((e as CustomEvent<string>).detail);
    window.addEventListener('retour', notify);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          const el = node instanceof Element ? node : node.parentElement;
          const cible = el?.closest('[role="alert"],[role="status"]');
          if (cible && !cible.closest('.flash') && !cible.classList.contains('sr-only'))
            show(cible.textContent ?? '');
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      window.removeEventListener('retour', notify);
    };
  }, []);
  const titre = user?.profil
    ? 'Profil attribué · ' + user.profil.nom
    : user?.lien === '/admin'
      ? 'Pilotage des commandes'
      : user?.lien === '/livreur'
        ? 'Votre tournée'
        : user?.lien.startsWith('/admin/')
          ? 'Votre catalogue'
          : 'Le marché du jour';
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
              {user.nom} · {user.lien === '/compte' ? 'Mon compte' : 'Mon espace'}
            </span>
          </Link>
          <button aria-label="Notifications" onClick={() => dialog.current?.showModal()}>
            <Bell size={19} />
          </button>
          <BoutonDeconnexion />
        </aside>
      )}
      <dialog className="event" ref={dialog}>
        <div className="eventPhoto" />
        <div className="p-6">
          <p className="text-sm font-bold text-primary">Bienvenue {user?.nom}</p>
          {user?.annonce?.texte && (
            <p className="my-3 rounded-xl bg-soft p-3 wrap-anywhere">{user.annonce.texte}</p>
          )}
          <h2 className="my-2 font-display text-2xl font-bold">{titre}</h2>
          <p>
            {user?.profil
              ? 'Vos droits · ' + user.profil.actions.map((a) => libelles[a]).join(', ')
              : user?.lien === '/compte'
                ? 'Retrouvez les produits de saison et préparez votre panier.'
                : 'Retrouvez vos activités et vos outils dans votre espace.'}
          </p>
          <Link
            href={user?.lien === '/compte' ? '/marche' : (user?.lien ?? '/')}
            onClick={() => dialog.current?.close()}
            className="mt-5 inline-block rounded-pill bg-primary px-5 py-3 font-bold text-primary-foreground"
          >
            Continuer
          </Link>
          <Link href="/evenements" className="block mt-4 text-primary font-semibold" onClick={()=>dialog.current?.close()}>Tous mes événements →</Link>
          <button
            className="absolute top-3 right-3 rounded-full bg-white p-3 text-black"
            aria-label="Fermer"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
      </dialog>
      {message && (
        <button className="flash" role="status" onClick={() => setMessage('')}>
          {message} ×
        </button>
      )}
    </>
  );
}
