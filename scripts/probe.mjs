// Разовый диагностический запрос к странице: node scripts/probe.mjs <devtools-url> <js-выражение>
const devtools = process.argv[2] ?? 'http://127.0.0.1:9223';
const expression = process.argv[3] ?? 'document.title';

const targets = await (await fetch(`${devtools}/json/list`)).json();
const page = targets.find((target) => target.type === 'page');
if (!page) throw new Error('Страница не найдена');

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

const result = await new Promise((resolve) => {
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id === 1) resolve(message);
  });
  socket.send(
    JSON.stringify({
      id: 1,
      method: 'Runtime.evaluate',
      params: { expression, returnByValue: true, awaitPromise: true },
    }),
  );
});

console.log(JSON.stringify(result.result?.result?.value ?? result, null, 2));
socket.close();
