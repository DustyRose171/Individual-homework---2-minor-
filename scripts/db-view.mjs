// Снимок базы + запуск DB Browser for SQLite на этом снимке.
// Запуск: node scripts/db-view.mjs (или npm run db:view, или open-db.cmd)
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeSnapshot } from './db-snapshot.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const exe = join(root, '.tools', 'db-browser', 'DB Browser for SQLite.exe');

if (!existsSync(exe)) {
  console.error('Не найден DB Browser for SQLite: .tools/db-browser/DB Browser for SQLite.exe');
  console.error('Скачайте портативную сборку win64 и распакуйте её в .tools/db-browser (см. README.md).');
  process.exit(1);
}

let snapshot;
try {
  snapshot = await makeSnapshot();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

console.log(`Снимок базы: ${relative(root, snapshot.target)} (${Math.round(snapshot.size / 1024)} КБ)`);
console.log(`  пользователей: ${snapshot.counts.users}, сессий: ${snapshot.counts.sessions}, заметок: ${snapshot.counts.notes}`);
console.log('Открываю DB Browser for SQLite…');

const child = spawn(exe, [snapshot.target], {
  cwd: root,
  detached: true,
  stdio: 'ignore',
});
child.unref();
