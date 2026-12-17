import { describe, expect, it } from 'vitest';

import {
  ROLES_ADMIN,
  ROLES_CATALOGUE,
  ROLES_SUPERVISION,
  aLeRole,
} from '@/features/auth/roles';
import {
  ROLES_DASHBOARD,
  SECTIONS_ADMIN,
  rolesSection,
  sectionsVisibles,
} from '@/features/admin/navigation';

describe('aLeRole', () => {
  it('accepte dès qu’un rôle correspond', () => {
    expect(aLeRole(['CLIENT', 'GESTIONNAIRE'], ROLES_ADMIN)).toBe(true);
  });

  it('refuse un acteur sans rôle', () => {
    expect(aLeRole([], ROLES_ADMIN)).toBe(false);
  });

  it('n’accorde aucune hiérarchie : ADMIN n’est pas LIVREUR', () => {
    expect(aLeRole(['ADMIN'], ['LIVREUR'])).toBe(false);
  });

  it('refuse un simple client sur le catalogue', () => {
    expect(aLeRole(['CLIENT'], ROLES_CATALOGUE)).toBe(false);
  });

  it('laisse passer le SUPER_ADMIN partout : c’est le compte de la propriétaire', () => {
    expect(aLeRole(['SUPER_ADMIN'], ['LIVREUR'])).toBe(true);
    expect(aLeRole(['CLIENT', 'SUPER_ADMIN'], ROLES_CATALOGUE)).toBe(true);
    expect(aLeRole(['SUPER_ADMIN'], [])).toBe(true);
  });
});

describe('navigation du dashboard', () => {
  it('ne montre à un agent que les sections de catalogue', () => {
    const cles = sectionsVisibles(['AGENT']).map((s) => s.cle);
    expect(cles).toEqual(['produits', 'plats']);
  });

  it('ne montre rien à un client ni à un livreur', () => {
    expect(sectionsVisibles(['CLIENT'])).toEqual([]);
    expect(sectionsVisibles(['LIVREUR'])).toEqual([]);
  });

  it('réserve les utilisateurs et le journal à la supervision', () => {
    const gestionnaire = sectionsVisibles(['GESTIONNAIRE']).map((s) => s.cle);
    expect(gestionnaire).not.toContain('utilisateurs');
    expect(gestionnaire).not.toContain('journal');
    expect(sectionsVisibles(['ADMIN']).map((s) => s.cle)).toContain('journal');
  });

  it('ouvre tout à SUPER_ADMIN', () => {
    expect(sectionsVisibles(['SUPER_ADMIN'])).toHaveLength(SECTIONS_ADMIN.length);
  });

  it('rolesSection rend exactement les rôles de la table', () => {
    expect(rolesSection('utilisateurs')).toEqual(ROLES_SUPERVISION);
    expect(rolesSection('produits')).toEqual(ROLES_CATALOGUE);
  });

  it('refuse une section inconnue plutôt que de laisser passer', () => {
    // @ts-expect-error clé volontairement hors table
    expect(() => rolesSection('comptabilite')).toThrow();
  });

  it('la garde du layout couvre tous les rôles des sections', () => {
    for (const section of SECTIONS_ADMIN) {
      for (const role of section.roles) expect(ROLES_DASHBOARD).toContain(role);
    }
    expect(ROLES_DASHBOARD).not.toContain('CLIENT');
    expect(ROLES_DASHBOARD).not.toContain('LIVREUR');
  });

  it('chaque section a un chemin sous /admin et une icône', () => {
    for (const section of SECTIONS_ADMIN) {
      expect(section.href.startsWith('/admin')).toBe(true);
      expect(section.icone.length).toBeGreaterThan(0);
    }
    const chemins = SECTIONS_ADMIN.map((s) => s.href);
    expect(new Set(chemins).size).toBe(chemins.length);
  });
});
