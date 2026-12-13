// Создание или обновление тестового пользователя из переменных окружения.
// Пароль берётся из SEED_PASSWORD и в коде не хранится.
import { loadConfig, loadEnvFile } from './config.js';
import { openDatabase } from './db.js';
import { createUsersRepository } from './repositories/users.js';
import { hashPassword } from './auth/password.js';
import { normalizeEmail, validateCredentials } from './auth/service.js';

loadEnvFile();
const config = loadConfig();

if (!config.seedEmail || !config.seedPassword) {
  console.error('Не заданы SEED_EMAIL и SEED_PASSWORD.');
  console.error('Скопируйте .env.example в .env, заполните значения и повторите: npm run seed');
  process.exit(1);
}

const { email, password } = validateCredentials({
  email: config.seedEmail,
  password: config.seedPassword,
});

const db = openDatabase(config.dbPath);
const users = createUsersRepository(db);
const passwordHash = await hashPassword(password);
const existing = users.findByEmail(normalizeEmail(email));

if (existing) {
  users.updatePassword(existing.id, passwordHash);
  console.log(`Пароль тестового пользователя обновлён: ${email}`);
} else {
  users.create({ email, passwordHash });
  console.log(`Тестовый пользователь создан: ${email}`);
}
console.log(`База: ${config.dbPath}`);
db.close();
