// Проверка интерфейса в headless-браузере через DevTools Protocol.
// Запуск: node scripts/check-ui.mjs [url-devtools] [base-url]
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const places = JSON.parse(readFileSync(join(root, 'src', 'data', 'places.json'), 'utf8'));
const devtools = process.argv[2] ?? 'http://127.0.0.1:9222';
const baseUrl = process.argv[3] ?? 'http://127.0.0.1:5173';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function findPage() {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      const response = await fetch(`${devtools}/json/list`);
      const targets = await response.json();
      const page = targets.find((target) => target.type === 'page' && target.url.startsWith(baseUrl));
      if (page) return page;
    } catch {
      // браузер ещё поднимается
    }
    await sleep(250);
  }
  throw new Error('Не нашёл страницу приложения в DevTools');
}

const page = await findPage();
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let messageId = 0;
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
  messageId += 1;
  const id = messageId;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const message = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
    userGesture: true,
  });
  if (message.result?.exceptionDetails) {
    throw new Error(message.result.exceptionDetails.exception?.description ?? 'Ошибка в браузере');
  }
  return message.result?.result?.value;
}

const SNAPSHOT = `(() => ({
  markers: document.querySelectorAll('.site-marker').length,
  total: document.querySelector('.stats-total')?.textContent.replace(/\\s+/g, ' ').trim(),
  regions: Object.fromEntries([...document.querySelectorAll('.stats-regions li')]
    .map((li) => [li.firstElementChild.textContent.trim(), Number(li.lastElementChild.textContent)])),
  activeFilter: document.querySelector('.filters .btn.active')?.textContent.trim(),
}))()`;

const results = [];

await sleep(1500);
results.push({ step: 'старт', ...(await evaluate(SNAPSHOT)) });

await evaluate(`(() => {
  const button = [...document.querySelectorAll('.filters .btn')].find((item) => item.textContent.trim() === 'Греческие');
  button.click();
  return true;
})()`);
await sleep(400);
results.push({ step: 'фильтр «Греческие»', ...(await evaluate(SNAPSHOT)) });

await evaluate(`(() => {
  const button = [...document.querySelectorAll('.filters .btn')].find((item) => item.textContent.trim() === 'Все');
  button.click();
  return true;
})()`);
await sleep(400);
results.push({ step: 'сброс на «Все»', ...(await evaluate(SNAPSHOT)) });

const ephesus = places.find((place) => /ephes/i.test(place.name));
const popup = await evaluate(`(() => {
  const dot = document.querySelector('.site-marker span[data-site-id="${ephesus?.id}"]');
  const marker = dot?.closest('.site-marker');
  if (!marker) return { error: 'маркер не найден' };
  marker.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
  return { clicked: true, siteId: ${ephesus?.id} };
})()`);
await sleep(600);

results.push({
  step: `попап «${ephesus?.name}»`,
  clicked: popup,
  popup: await evaluate(`(() => {
    const title = document.querySelector('.leaflet-popup .popup h3');
    if (!title) return null;
    return {
      title: title.textContent.trim(),
      type: document.querySelector('.leaflet-popup .popup-type')?.textContent.trim(),
      description: document.querySelector('.leaflet-popup .popup-description')?.textContent.slice(0, 80) + '…',
      link: document.querySelector('.leaflet-popup .popup a')?.href,
      hasCloseButton: Boolean(document.querySelector('.leaflet-popup-close-button')),
    };
  })()`),
});

const closed = await evaluate(`(() => {
  const close = document.querySelector('.leaflet-popup-close-button');
  if (!close) return 'нет кнопки закрытия';
  close.click();
  return true;
})()`);
await sleep(300);
results.push({
  step: 'закрытие попапа',
  closed,
  popupAfterClose: await evaluate(`Boolean(document.querySelector('.leaflet-popup'))`),
});

console.log(JSON.stringify({ results }, null, 2));
socket.close();
