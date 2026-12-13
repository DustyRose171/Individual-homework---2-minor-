// Параллельный запуск API и Vite в одном терминале: npm run dev.
// Вывод обоих процессов идёт в консоль как есть.
import { spawn } from 'node:child_process';

const children = [];
let shuttingDown = false;

function start(label, args) {
  const child = spawn(process.execPath, args, { stdio: 'inherit', env: process.env });
  child.on('exit', (code) => {
    if (shuttingDown) return;
    console.error(`[dev] процесс "${label}" завершился с кодом ${code}`);
    shutdown(code ?? 1);
  });
  children.push(child);
  return child;
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(code), 300);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

start('api', ['server/index.js']);
start('web', ['node_modules/vite/bin/vite.js']);
