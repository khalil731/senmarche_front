import { describe, expect, it } from 'vitest';

import {
  blocageAutorise,
  changementRolesAutorise,
  rolesAttribuables,
} from '@/features/admin/roles-attribution';

describe('rolesAttribuables', () => {
  it('cache ADMIN et SUPER_ADMIN à un administrateur simple', () => {
    const liste = rolesAttribuables(['ADMIN']);
    expect(liste).not.toContain('ADMIN');
    expect(liste).not.toContain('SUPER_ADMIN');
    expect(liste).toContain('LIVREUR');
  });

  it('ouvre tout au super administrateur', () => {
    expect(rolesAttribuables(['SUPER_ADMIN'])).toContain('SUPER_ADMIN');
  });
});

describe('changementRolesAutorise', () => {
  const base = { rolesActeur: ['ADMIN'], cibleEstActeur: false };

  it('accepte l’ajout d’un rôle ordinaire', () => {
    const verdict = changementRolesAutorise({
      ...base,
      rolesAvant: ['CLIENT'],
      rolesApres: ['CLIENT', 'LIVREUR'],
    });
    expect(verdict).toEqual({ ok: true, roles: ['CLIENT', 'LIVREUR'] });
  });

  it('refuse de retirer le rôle Client', () => {
    expect(
      changementRolesAutorise({ ...base, rolesAvant: ['CLIENT'], rolesApres: ['LIVREUR'] }),
    ).toEqual({ ok: false, raison: 'client-obligatoire' });
  });

  it('refuse à un administrateur d’accorder ADMIN', () => {
    expect(
      changementRolesAutorise({
        ...base,
        rolesAvant: ['CLIENT'],
        rolesApres: ['CLIENT', 'ADMIN'],
      }),
    ).toEqual({ ok: false, raison: 'reserve-super-admin' });
  });

  it('laisse un super administrateur accorder ADMIN', () => {
    const verdict = changementRolesAutorise({
      rolesActeur: ['SUPER_ADMIN'],
      rolesAvant: ['CLIENT'],
      rolesApres: ['CLIENT', 'ADMIN'],
      cibleEstActeur: false,
    });
    expect(verdict.ok).toBe(true);
  });

  it('empêche de se retirer soi-même la supervision', () => {
    expect(
      changementRolesAutorise({
        rolesActeur: ['SUPER_ADMIN'],
        rolesAvant: ['CLIENT', 'SUPER_ADMIN'],
        rolesApres: ['CLIENT'],
        cibleEstActeur: true,
      }),
    ).toEqual({ ok: false, raison: 'auto-retrait' });
  });

  it('laisse s’ajouter un rôle à soi-même', () => {
    const verdict = changementRolesAutorise({
      rolesActeur: ['SUPER_ADMIN'],
      rolesAvant: ['CLIENT', 'SUPER_ADMIN'],
      rolesApres: ['CLIENT', 'SUPER_ADMIN', 'LIVREUR'],
      cibleEstActeur: true,
    });
    expect(verdict.ok).toBe(true);
  });

  it('refuse un rôle inconnu et une sélection inchangée', () => {
    expect(
      changementRolesAutorise({ ...base, rolesAvant: ['CLIENT'], rolesApres: ['CLIENT', 'ROI'] }),
    ).toEqual({ ok: false, raison: 'role-inconnu' });
    expect(
      changementRolesAutorise({ ...base, rolesAvant: ['CLIENT'], rolesApres: ['CLIENT'] }),
    ).toEqual({ ok: false, raison: 'aucun-changement' });
  });
});

describe('blocageAutorise', () => {
  it('interdit l’auto-blocage', () => {
    expect(
      blocageAutorise({ rolesActeur: ['SUPER_ADMIN'], cibleEstActeur: true, bloquer: true }),
    ).toBe(false);
  });

  it('autorise un débloquage de son propre compte', () => {
    expect(
      blocageAutorise({ rolesActeur: ['ADMIN'], cibleEstActeur: true, bloquer: false }),
    ).toBe(true);
  });

  it('refuse un gestionnaire', () => {
    expect(
      blocageAutorise({ rolesActeur: ['GESTIONNAIRE'], cibleEstActeur: false, bloquer: true }),
    ).toBe(false);
  });
});

describe('création de compte par l’administratrice', () => {
  it('ouvre un compte d’agent depuis rien', () => {
    const verdict = changementRolesAutorise({
      rolesActeur: ['SUPER_ADMIN'],
      rolesAvant: [],
      rolesApres: ['CLIENT', 'AGENT'],
      cibleEstActeur: false,
    });
    expect(verdict).toEqual({ ok: true, roles: ['CLIENT', 'AGENT'] });
  });

  it('refuse un compte sans le socle CLIENT', () => {
    const verdict = changementRolesAutorise({
      rolesActeur: ['SUPER_ADMIN'],
      rolesAvant: [],
      rolesApres: ['AGENT'],
      cibleEstActeur: false,
    });
    expect(verdict).toEqual({ ok: false, raison: 'client-obligatoire' });
  });

  it('refuse à un ADMIN d’ouvrir un compte SUPER_ADMIN', () => {
    const verdict = changementRolesAutorise({
      rolesActeur: ['ADMIN'],
      rolesAvant: [],
      rolesApres: ['CLIENT', 'SUPER_ADMIN'],
      cibleEstActeur: false,
    });
    expect(verdict).toEqual({ ok: false, raison: 'reserve-super-admin' });
  });
});
