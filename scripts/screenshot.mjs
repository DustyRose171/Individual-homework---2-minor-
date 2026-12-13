// Снимок страницы с эмуляцией размера вьюпорта.
// node scripts/screenshot.mjs <devtools> <width> <height> <out> [siteId для открытия попапа]
import { writeFileSync } from 'node:fs';

const [, , devtools = 'http://127.0.0.1:9222', width = '1440', height = '900', out = 'screenshots/shot.png', siteId] =
  process.argv;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const targets = await (await fetch(`${devtools}/json/list`)).json();
const page = targets.find((target) => target.type === 'page');
if (!page) throw new Error('Страница не найдена');

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let id = 0;
const pending = new Map();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  const resolve = pending.get(message.id);
  if (resolve) {
    pending.delete(message.id);
    resolve(message);
  }
});

function send(method, params = {}) {
  id += 1;
  const current = id;
  return new Promise((resolve) => {
    pending.set(current, resolve);
    socket.send(JSON.stringify({ id: current, method, params }));
  });
}

await send('Emulation.setDeviceMetricsOverride', {
  width: Number(width),
  height: Number(height),
  deviceScaleFactor: 1,
  mobile: Number(width) < 768,
});
await sleep(1500);

if (siteId) {
  const click = await send('Runtime.evaluate', {
    expression: `(() => {
      const dot = document.querySelector('.site-marker span[data-site-id="${siteId}"]');
      if (!dot) return 'маркер не найден';
      dot.closest('.site-marker').dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, view: window }),
      );
      return 'клик';
    })()`,
    returnByValue: true,
    userGesture: true,
  });
  console.log(`Попап: ${click.result?.result?.value}`);
  await sleep(900);
}

const metrics = await send('Runtime.evaluate', {
  expression:
    'JSON.stringify({ innerW: window.innerWidth, panelW: Math.round(document.querySelector(".panel").getBoundingClientRect().width), panelRight: Math.round(document.querySelector(".panel").getBoundingClientRect().right), popup: Boolean(document.querySelector(".leaflet-popup")), popupLeft: (() => { const p = document.querySelector(".leaflet-popup"); return p ? Math.round(p.getBoundingClientRect().left) : null; })() })',
  returnByValue: true,
});
console.log(metrics.result?.result?.value);

const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
console.log(`Скриншот: ${out}`);
socket.close();
