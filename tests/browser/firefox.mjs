const origin = 'http://localhost:3000';
const driver = 'http://127.0.0.1:' + (process.env.WEBDRIVER_PORT ?? '4447');
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function request(path, method = 'GET', body) {
  const response = await fetch(driver + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const { value } = await response.json();
  if (!response.ok) throw new Error(value.message);
  return value;
}
const { sessionId, capabilities } = await request('/session', 'POST', {
  capabilities: {
    alwaysMatch: {
      browserName: 'firefox',
      webSocketUrl: true,
      pageLoadStrategy: 'eager',
      'moz:firefoxOptions': {
        args: ['-headless'],
        ...(process.env.FIREFOX_BINARY && { binary: process.env.FIREFOX_BINARY }),
      },
    },
  },
});
const session = '/session/' + sessionId;
const socket = new WebSocket(capabilities.webSocketUrl);
const wd = (path, method, body) => request(session + path, method, body);
const js = (script, ...args) => wd('/execute/sync', 'POST', { script, args });
const visit = (path) => wd('/url', 'POST', { url: origin + '/fr/' + path });
async function until(check, message) {
  for (let i = 0; i < 120; i++) {
    if (await check()) return;
    await pause(200);
  }
  throw Error(
    message +
      ' — ' +
      JSON.stringify(
        await js(
          "return {url:location.href,title:document.title,bar:document.querySelector('.sessionBar')?.outerHTML,body:document.body.innerText.slice(0,350)}",
        ),
      ),
  );
}
async function jusquConfirmation() {
  const selecteur = 'dialog[aria-labelledby=confirmation-titre][open] button:last-child';
  await until(
    () => js('return !!document.querySelector(arguments[0])', selecteur),
    'Confirmation attendue',
  );
  await js('document.querySelector(arguments[0]).click()', selecteur);
}
let serial = 0;
function bidi(method, params) {
  const id = ++serial;
  return new Promise((resolve, reject) => {
    const receive = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id !== id) return;
      socket.removeEventListener('message', receive);
      if (msg.error) reject(Error(msg.message));
      else resolve(msg.result);
    };
    socket.addEventListener('message', receive);
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function keyInput(selector, text) {
  const e = await wd('/element', 'POST', { using: 'css selector', value: selector });
  const id = Object.values(e)[0];
  await wd('/element/' + id + '/value', 'POST', { text });
}
if (socket.readyState !== 1)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
const {
  contexts: [tab],
} = await bidi('browsingContext.getTree', {});

export async function dimension(width, height) {
  await bidi('browsingContext.setViewport', { context: tab.context, viewport: { width, height } });
}
export async function fermer() {
  socket.close();
  await wd('', 'DELETE');
}
export async function attendreInteractions() {
  await until(
    () =>
      js(
        `const btn=document.querySelector('.sessionBar button[aria-controls=annonces-dialog]');if(!btn)return false;btn.click();return !!document.querySelector('dialog.event[open]');`,
      ),
    'Activation des interactions',
  );
  await js("document.querySelectorAll('dialog[open]').forEach(d=>d.close())");
}
export { wd, js, visit, until, keyInput, jusquConfirmation };
