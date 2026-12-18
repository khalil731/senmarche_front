import { afterEach, expect, it, vi } from 'vitest';
import { notifierAgent } from '../src/features/admin/mail-agent';
import { normaliser, accueilAgent } from '../src/features/admin/permissions';
const profil = { nom: 'Stock', actions: normaliser(['stock']) };
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it('sépare consultation, stock et édition', () => {
  expect(profil.actions).toEqual(['produits', 'stock']);
  expect(normaliser(['modifierPlat'])).toEqual(['plats', 'modifierPlat']);
  expect(accueilAgent(normaliser(['creerPlat']))).toBe('/admin/plats');
});
it('ne transmet aucune adresse fictive', async () => {
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  await notifierAgent('demo@senmarche.invalid', profil);
  expect(send).not.toHaveBeenCalled();
});
it('envoie le profil et gère un refus du fournisseur', async () => {
  vi.stubEnv('RESEND_API_KEY', 'test');
  vi.stubEnv('SENMARCHE_MAIL_FROM', 'test@example.org');
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000');
  const send = vi.fn().mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ ok: false });
  vi.stubGlobal('fetch', send);
  expect(await notifierAgent('agent@example.org', profil)).toContain('accepté');
  expect(send.mock.calls[0][1].body).toContain('Gérer les stocks');
  expect(await notifierAgent('agent@example.org', profil)).toContain('Échec');
});
