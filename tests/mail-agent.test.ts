import { afterEach, expect, it, vi } from 'vitest';
import { notifierAgent } from '@/features/admin/mail-agent';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it('notifie le bon destinataire avec les actions de son profil et distingue un refus du service mail', async () => {
  vi.stubEnv('BREVO_API_KEY', 'test-local');
  vi.stubEnv('SENMARCHE_MAIL_FROM', 'noreply@example.org');
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://boutique.invalid');
  const envoi = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 202 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }));
  vi.stubGlobal('fetch', envoi);
  const profil = { nom: 'Inventaire', actions: ['stock' as const] };
  expect(await notifierAgent('agent@example.org', profil)).toMatch(/accepté/);
  const message = JSON.parse(envoi.mock.calls[0][1].body);
  expect(message.to).toEqual([{ email: 'agent@example.org' }]);
  expect(message.textContent).toContain('Inventaire');
  expect(message.textContent).toContain('Gérer les stocks');
  expect(await notifierAgent('agent@example.org', profil)).toMatch(/Échec/);
  expect(await notifierAgent(null, profil)).toMatch(/application/);
  expect(envoi).toHaveBeenCalledTimes(2);
});
