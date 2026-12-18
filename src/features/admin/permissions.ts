export const codes = [
  'produits',
  'creerProduit',
  'modifierProduit',
  'stock',
  'plats',
  'creerPlat',
  'modifierPlat',
  'media',
  'remplacement',
  'tableauDeBord',
  'commandes',
  'statut',
  'affecter',
  'rembourser',
  'publier',
  'prix',
  'reclamations',
  'traiter',
  'promotions',
  'codePromo',
  'activerPromo',
  'flash',
  'fidelite',
  'cadeau',
  'bareme',
  'utilisateurs',
  'creerCompte',
  'bloquer',
  'evenement',
  'journal',
] as const;
export type ActionAgent = (typeof codes)[number];
export const libelles: Record<ActionAgent, string> = {
  produits: 'Consulter les produits',
  creerProduit: 'Créer un produit',
  modifierProduit: 'Modifier un produit',
  stock: 'Gérer les stocks',
  plats: 'Consulter les plats',
  creerPlat: 'Créer un plat',
  modifierPlat: 'Modifier un plat',
  media: 'Importer des photos',
  tableauDeBord: 'Voir les indicateurs et les ventes',
  commandes: 'Consulter les commandes',
  statut: 'Changer le statut des commandes',
  affecter: 'Affecter un livreur',
  rembourser: 'Rembourser une commande',
  publier: 'Publier ou retirer un produit',
  prix: 'Modifier les prix',
  reclamations: 'Consulter les réclamations',
  traiter: 'Traiter une réclamation',
  promotions: 'Voir les promotions',
  codePromo: 'Enregistrer un code promo',
  activerPromo: 'Activer ou suspendre un code',
  flash: 'Gérer les ventes flash',
  fidelite: 'Voir la fidélité',
  cadeau: 'Offrir des points',
  bareme: 'Modifier le barème',
  utilisateurs: 'Consulter les comptes',
  creerCompte: 'Créer un compte client ou livreur',
  bloquer: 'Bloquer ou débloquer un client ou livreur',
  evenement: 'Publier une annonce',
  journal: 'Consulter le journal',
  remplacement: 'Proposer un remplacement',
};
export function normaliser(actions: ActionAgent[]) {
  const resultat = new Set(actions);
  if (actions.some((a) => ['creerProduit', 'modifierProduit', 'stock'].includes(a)))
    resultat.add('produits');
  if (actions.some((a) => ['creerPlat', 'modifierPlat'].includes(a))) resultat.add('plats');
  for (const a of actions) {
    const parent = parents[a];
    if (parent) resultat.add(parent);
  }
  return codes.filter((a) => resultat.has(a));
}
export function accueilAgent(actions: ActionAgent[]) {
  const section = sections.find((s) => actions.includes(s));
  return section === 'tableauDeBord' ? '/admin' : '/admin/' + (section ?? 'produits');
}

export const sections = [
  'tableauDeBord',
  'commandes',
  'produits',
  'plats',
  'reclamations',
  'promotions',
  'fidelite',
  'utilisateurs',
  'journal',
] as const;
const parents: Partial<Record<ActionAgent, ActionAgent>> = {
  statut: 'commandes',
  affecter: 'commandes',
  rembourser: 'commandes',
  remplacement: 'commandes',
  publier: 'produits',
  prix: 'produits',
  traiter: 'reclamations',
  codePromo: 'promotions',
  activerPromo: 'promotions',
  flash: 'promotions',
  cadeau: 'fidelite',
  bareme: 'fidelite',
  creerCompte: 'utilisateurs',
  bloquer: 'utilisateurs',
  evenement: 'utilisateurs',
};
export function standard(a: ActionAgent) {
  return [
    'produits',
    'creerProduit',
    'modifierProduit',
    'stock',
    'plats',
    'creerPlat',
    'modifierPlat',
    'media',
  ].includes(a);
}
