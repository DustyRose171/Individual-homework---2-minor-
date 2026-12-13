// Конфигурация приложения. Все значения читаются из переменных окружения
// с безопасными значениями по умолчанию; секретов в коде нет.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function loadEnvFile() {
  try {
    process.loadEnvFile(resolve(root, '.env'));
  } catch {
    // .env не обязателен: значения могут приходить из окружения
  }
}

function toNumber(value, fallback) {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function loadConfig(env = process.env) {
  return {
    root,
    port: toNumber(env.PORT, 3001),
    host: env.HOST || '127.0.0.1',
    dbPath: resolve(root, env.DB_PATH || 'data/app.db'),
    sessionTtlHours: toNumber(env.SESSION_TTL_HOURS, 168),
    cookieName: env.COOKIE_NAME || 'anatolia_session',
    cookieSecure: env.COOKIE_SECURE === 'true',
    devOrigin: env.DEV_ORIGIN || 'http://localhost:5173',
    seedEmail: env.SEED_EMAIL || '',
    seedPassword: env.SEED_PASSWORD || '',
  };
}

export { loadEnvFile };
