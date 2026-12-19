/**
 * Entrée de page : à chaque navigation, le contenu monte en fondu
 * (`.page-entree`, styles/revelation.css). Rien ne bouge si l'appareil
 * demande moins de mouvement ou économise ses données.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-entree">{children}</div>;
}
