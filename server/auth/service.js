// Сервис авторизации: регистрация, вход, сессии.
// Не знает про HTTP и про SQLite — работает через репозитории,
// поэтому тестовый вход можно заменить на внешний провайдер.
import { createHash, randomBytes } from 'node:crypto';
import { hashPassword, verifyPassword } from './password.js';

export class AuthError extends Error {
  constructor(code, status, message) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 200;

export function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

export function validateCredentials({ email, password }) {
  const normalized = normalizeEmail(email);
  if (!EMAIL_PATTERN.test(normalized)) {
    throw new AuthError('INVALID_EMAIL', 400, 'Укажите корректный email');
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new AuthError('WEAK_PASSWORD', 400, `Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов`);
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new AuthError('WEAK_PASSWORD', 400, 'Слишком длинный пароль');
  }
  return { email: normalized, password };
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function createAuthService({ users, sessions, config }) {
  const ttlMs = config.sessionTtlHours * 60 * 60 * 1000;

  async function register({ email, password }) {
    const valid = validateCredentials({ email, password });
    if (users.findByEmail(valid.email)) {
      throw new AuthError('EMAIL_TAKEN', 409, 'Пользователь с таким email уже существует');
    }
    const passwordHash = await hashPassword(valid.password);
    return users.create({ email: valid.email, passwordHash });
  }

  async function login({ email, password }) {
    const normalized = normalizeEmail(email);
    const user = users.findByEmail(normalized);
    const passwordValid = user
      ? await verifyPassword(String(password ?? ''), user.password_hash)
      : false;

    if (!user || !passwordValid) {
      throw new AuthError('INVALID_CREDENTIALS', 401, 'Неверный email или пароль');
    }
    return user;
  }

  function createSession(user) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + ttlMs).toISOString();
    sessions.create({ tokenHash: hashToken(token), userId: user.id, expiresAt });
    return { token, expiresAt, maxAgeSeconds: Math.floor(ttlMs / 1000) };
  }

  function resolveSession(token) {
    if (!token) return null;
    const session = sessions.findValid(hashToken(token));
    if (!session) return null;
    return users.findById(session.user_id) ?? null;
  }

  function destroySession(token) {
    if (token) sessions.remove(hashToken(token));
  }

  function destroyAllSessions(userId) {
    sessions.removeForUser(userId);
  }

  function publicUser(user) {
    return user ? { id: user.id, email: user.email } : null;
  }

  return { register, login, createSession, resolveSession, destroySession, destroyAllSessions, publicUser };
}
