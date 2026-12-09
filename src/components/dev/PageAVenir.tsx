import { getTranslations } from 'next-intl/server';

/**
 * Écran d'attente d'une section pas encore construite.
 *
 * La tâche 1.1 livre la navigation : ses cinq destinations doivent exister,
 * sinon la barre basse mène à des 404. Chaque écran annonce la tâche du backlog
 * qui le remplacera (`docs/03_SPRINTS.md`), pour qu'aucun de ces placeholders
 * ne traîne jusqu'à la bêta.
 */
export async function PageAVenir({ cle, tache }: { cle: string; tache: string }) {
  const t = await getTranslations('aVenir');

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-16 sm:px-6">
      <p className="text-sm font-semibold tracking-wide text-primary uppercase">{t('etiquette')}</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{t(cle)}</h1>
      <p className="mt-3 max-w-prose text-muted-foreground">{t('texte', { tache })}</p>
    </div>
  );
}
