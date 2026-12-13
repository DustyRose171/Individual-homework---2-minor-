// Точка входа сервера: конфиг → база → репозитории → сервисы → HTTP.
import { join } from 'node:path';
import { loadConfig, loadEnvFile } from './config.js';
import { openDatabase } from './db.js';
import { createUsersRepository } from './repositories/users.js';
import { createSessionsRepository } from './repositories/sessions.js';
import { createNotesRepository } from './repositories/notes.js';
import { createFavoritesRepository } from './repositories/favorites.js';
import { createAuthService } from './auth/service.js';
import { createApp } from './http/app.js';

loadEnvFile();
const config = loadConfig();

const db = openDatabase(config.dbPath);
const users = createUsersRepository(db);
const sessions = createSessionsRepository(db);
const notes = createNotesRepository(db);
const favorites = createFavoritesRepository(db);
const auth = createAuthService({ users, sessions, config });

sessions.removeExpired();
const cleanup = setInterval(() => sessions.removeExpired(), 60 * 60 * 1000);
cleanup.unref();

const app = createApp({
  config,
  auth,
  notes,
  favorites,
  distDir: join(config.root, 'dist'),
});

const server = app.listen(config.port, config.host, () => {
  console.log(`[api] http://${config.host}:${config.port}`);
  console.log(`[api] база: ${config.dbPath}`);
});

function shutdown() {
  clearInterval(cleanup);
  server.close(() => {
    try {
      db.close();
    } catch {
      // база уже закрыта
    }
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
