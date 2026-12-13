// Снимок локальной базы: безопасная копия data/app.db для просмотра в DB Browser.
// Работает при запущенном сервере: используется online-backup API SQLite,
// поэтому копия согласована с WAL и не требует останавливать npm run dev.
//
// Запуск: node scripts/db-snapshot.mjs [--out путь] [--quiet]
//   --out    куда положить снимок (по умолчанию data/snapshots/anatolia-<дата>.db)
//   --quiet  напечатать только путь к снимку
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync, backup } from 'node:sqlite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const KEEP_SNAPSHOTS = 20;

const pad = (value) => String(value).padStart(2, '0');

function stamp(date = new Date()) {
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('-') + `_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

function pruneSnapshots(dir) {
  const files = readdirSync(dir)
    .filter((name) => /^anatolia-.*\.db$/.test(name))
    .map((name) => {
      const path = join(dir, name);
      return { path, time: statSync(path).mtimeMs };
    })
    .sort((a, b) => a.time - b.time);
  for (const file of files.slice(0, Math.max(0, files.length - KEEP_SNAPSHOTS))) {
    rmSync(file.path, { force: true });
  }
}

export async function makeSnapshot({ out, source = join(root, 'data', 'app.db') } = {}) {
  const sourcePath = resolve(source);
  if (!existsSync(sourcePath)) {
    throw new Error(`Не найден файл базы: ${relative(root, sourcePath)}. Сначала выполните npm run seed.`);
  }

  const defaultDir = join(root, 'data', 'snapshots');
  const target = out
    ? resolve(out)
    : join(defaultDir, `anatolia-${stamp()}.db`);
  mkdirSync(dirname(target), { recursive: true });

  const db = new DatabaseSync(sourcePath, { readOnly: true });
  try {
    await backup(db, target);
  } finally {
    db.close();
  }

  // Копия наследует WAL от источника; переводим её в обычный однофайловый режим,
  // чтобы рядом не оставались -wal/-shm и снимок можно было просто скопировать.
  const snapshot = new DatabaseSync(target);
  let counts;
  try {
    counts = {
      users: snapshot.prepare('SELECT COUNT(*) AS c FROM users').get().c,
      sessions: snapshot.prepare('SELECT COUNT(*) AS c FROM sessions').get().c,
      notes: snapshot.prepare('SELECT COUNT(*) AS c FROM notes').get().c,
    };
    snapshot.exec('PRAGMA journal_mode = DELETE');
  } finally {
    snapshot.close();
  }

  for (const suffix of ['-wal', '-shm']) {
    rmSync(`${target}${suffix}`, { force: true });
  }

  // Ротацию делаем только в собственной папке снимков, чтобы не трогать чужие файлы.
  if (!out) pruneSnapshots(defaultDir);
  return { source: sourcePath, target, counts, size: statSync(target).size };
}

const invokedDirectly =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf('--out');
  const out = outIndex >= 0 ? args[outIndex + 1] : undefined;
  const quiet = args.includes('--quiet');

  try {
    const result = await makeSnapshot({ out });
    if (quiet) {
      console.log(result.target);
    } else {
      console.log(`Снимок базы: ${relative(root, result.target)} (${Math.round(result.size / 1024)} КБ)`);
      console.log(`  пользователей: ${result.counts.users}`);
      console.log(`  сессий: ${result.counts.sessions}`);
      console.log(`  заметок: ${result.counts.notes}`);
      console.log('Открыть: npm run db:view или двойной клик по open-db.cmd');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
