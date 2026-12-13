// Проверка консоли: перезагружает страницу и собирает ошибки/исключения.
// node scripts/check-console.mjs <devtools>
const devtools = process.argv[2] ?? 'http://127.0.0.1:9222';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const targets = await (await fetch(`${devtools}/json/list`)).json();
const page = targets.find((target) => target.type === 'page');
if (!page) throw new Error('Страница не найдена');

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let messageId = 0;
const pending = new Map();
const problems = [];

socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);

  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
    return;
  }

  if (message.method === 'Runtime.exceptionThrown') {
    problems.push({ kind: 'exception', text: message.params.exceptionDetails?.text });
  }

  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    problems.push({
      kind: 'console.error',
      text: message.params.args.map((arg) => arg.value ?? arg.description).join(' '),
    });
  }

  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
    problems.push({ kind: 'log', text: message.params.entry.text });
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

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Page.reload', { ignoreCache: true });
await sleep(5000);

const state = await send('Runtime.evaluate', {
  expression:
    'JSON.stringify({ markers: document.querySelectorAll(".site-marker").length, total: document.querySelector(".stats-total")?.textContent })',
  returnByValue: true,
});

console.log(state.result?.result?.value);
console.log(JSON.stringify({ problems }, null, 2));
socket.close();
