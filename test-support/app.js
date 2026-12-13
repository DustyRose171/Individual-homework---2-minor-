// Тестовое приложение: временная БД в os.tmpdir(), без Vite и без .env.
// Важно: хелперы лежат вне test/, иначе node --test выполнит их как тесты.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../server/config.js';
import { openDatabase } from '../server/db.js';
import { createUsersRepository } from '../server/repositories/users.js';
import { createSessionsRepository } from '../server/repositories/sessions.js';
import { createNotesRepository } from '../server/repositories/notes.js';
import { createFavoritesRepository } from '../server/repositories/favorites.js';
import { createAuthService } from '../server/auth/service.js';
import { createApp } from '../server/http/app.js';

async function listen(dbPath) {
  const config = loadConfig({
    ...process.env,
    DB_PATH: dbPath,
    COOKIE_SECURE: 'false',
    DEV_ORIGIN: 'http://127.0.0.1:5173',
  });
  const db = openDatabase(dbPath);
  const auth = createAuthService({
    users: createUsersRepository(db),
    sessions: createSessionsRepository(db),
    config,
  });
  const app = createApp({
    config,
    auth,
    notes: createNotesRepository(db),
    favorites: createFavoritesRepository(db),
    distDir: null,
  });

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, '127.0.0.1');
    instance.once('listening', () => resolve(instance));
    instance.once('error', reject);
  });

  let closed = false;

  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    async close() {
      if (closed) return;
      closed = true;
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      db.close();
    },
  };
}

export async function startTestApp() {
  const dir = await mkdtemp(join(tmpdir(), 'anatolia-test-'));
  const dbPath = join(dir, 'test.db');
  let current = await listen(dbPath);
  let closed = false;

  return {
    get baseUrl() {
      return current.baseUrl;
    },
    get dbPath() {
      return dbPath;
    },
    async restart() {
      await current.close();
      current = await listen(dbPath);
    },
    async close() {
      if (closed) return;
      closed = true;
      await current.close();
      await rm(dir, { recursive: true, force: true });
    },
  };
}
