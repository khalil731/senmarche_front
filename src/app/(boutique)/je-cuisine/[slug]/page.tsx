import { PageAVenir } from '@/components/dev/PageAVenir';

/**
 * La page plat (sélecteur de personnes, ingrédients cochables) est la tâche
 * 1.6. Ce relais évite une 404 depuis les cartes « Plats populaires ».
 */
export default function Page() {
  return <PageAVenir cle="plat" tache="1.6" />;
}
