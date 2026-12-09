import { PageAVenir } from '@/components/dev/PageAVenir';

/**
 * La page produit est la tâche 1.5. Ce relais existe pour que les cartes des
 * carrousels de l'accueil (tâche 1.2) ne mènent pas à une 404.
 */
export default function Page() {
  return <PageAVenir cle="produit" tache="1.5" />;
}
