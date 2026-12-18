import { afterEach, expect, it, vi } from 'vitest';
import { envoyerMail, modeleMail } from '@/lib/mail';
import { envoyerCodeEmail } from '@/features/auth/mail-otp';
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it('échappe le contenu dynamique et refuse les liens actifs dangereux', () => {
  const html = modeleMail('<script>', ['<img onerror="evil">'], {
    texte: '<ouvrir>',
    url: 'https://example.org/?a=1&b=2',
  });
  expect(html).not.toContain('<script>');
  expect(html).toContain('&lt;img');
  expect(html).toContain('a=1&amp;b=2');
  expect(() => modeleMail('Test', [], { texte: 'Lien', url: 'javascript:alert(1)' })).toThrow();
});
it('envoie le code via Brevo en HTML et texte sans le mettre dans le sujet', async () => {
  vi.stubEnv('BREVO_API_KEY', 'cle-test');
  vi.stubEnv('SENMARCHE_MAIL_FROM', 'bonjour@example.org');
  const send = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', send);
  await envoyerCodeEmail('client@example.org', '123456');
  const [url, request] = send.mock.calls[0];
  const message = JSON.parse(request.body);
  expect(url).toBe('https://api.brevo.com/v3/smtp/email');
  expect(request.headers['api-key']).toBe('cle-test');
  expect(message.to).toEqual([{ email: 'client@example.org' }]);
  expect(message.subject).not.toContain('123456');
  expect(message.textContent).toContain('123456');
  expect(message.htmlContent).toContain('123456');
  expect(message.htmlContent).toContain('5 minutes');
});
it('refuse la configuration absente et les destinataires techniques sans appel réseau', async () => {
  vi.stubEnv('BREVO_API_KEY', '');
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  const message = { to: 'x@example.org', subject: 'Test', text: 'Texte', html: '<p>Texte</p>' };
  await expect(envoyerMail(message)).rejects.toThrow('configuré');
  vi.stubEnv('BREVO_API_KEY', 'test');
  vi.stubEnv('SENMARCHE_MAIL_FROM', 'bonjour@example.org');
  await expect(envoyerMail({ ...message, to: 'x@phone.senmarche.invalid' })).rejects.toThrow(
    'Destinataire',
  );
  expect(send).not.toHaveBeenCalled();
});
it('remonte les refus et pannes réseau sans exposer le contenu du fournisseur', async () => {
  vi.stubEnv('BREVO_API_KEY', 'test');
  vi.stubEnv('SENMARCHE_MAIL_FROM', 'bonjour@example.org');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
  await expect(envoyerCodeEmail('x@example.org', '123456')).rejects.toThrow('refusé');
});
