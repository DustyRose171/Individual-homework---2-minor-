// HTTP-слой: маршруты, cookie, проверка сессии. Про базу не знает —
// получает готовые репозитории и сервис авторизации.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import { AuthError } from '../auth/service.js';

const MAX_NOTE_LENGTH = 2000;

function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() === name) {
      return decodeURIComponent(part.slice(separator + 1).trim());
    }
  }
  return null;
}

function sessionCookie(name, value, maxAgeSeconds, secure) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function toNote(row) {
  return { placeId: row.place_id, body: row.body, updatedAt: row.updated_at };
}

function toFavorite(row) {
  return { placeId: row.place_id, createdAt: row.created_at };
}

function parsePlaceId(value) {
  const placeId = Number.parseInt(value, 10);
  if (!Number.isInteger(placeId) || placeId <= 0) {
    throw new AuthError('INVALID_PLACE', 400, 'Некорректный идентификатор объекта');
  }
  return placeId;
}

// localhost и 127.0.0.1 — один и тот же хост, сравниваем их одинаково.
function normalizeHost(host) {
  return String(host ?? '').replace(/^localhost(?=:|$)/, '127.0.0.1');
}

export function createApp({ config, auth, notes, favorites, distDir }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  // Защита от подделки запросов с чужих origin: cookie SameSite=Lax
  // плюс явная проверка заголовка Origin для изменяющих методов.
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.headers.origin;
    if (!origin) return next(); // curl и серверные вызовы
    const host = req.headers.host;
    const originHost = (() => {
      try {
        return new URL(origin).host;
      } catch {
        return '';
      }
    })();
    const allowed =
      normalizeHost(originHost) === normalizeHost(host) ||
      normalizeHost(originHost) === normalizeHost(new URL(config.devOrigin).host);
    if (!allowed) {
      return res.status(403).json({ error: 'FORBIDDEN_ORIGIN', message: 'Недопустимый источник запроса' });
    }
    return next();
  });

  // Определяем пользователя по cookie сессии.
  app.use('/api', (req, res, next) => {
    const token = readCookie(req.headers.cookie, config.cookieName);
    req.sessionToken = token;
    req.user = token ? auth.resolveSession(token) : null;
    next();
  });

  const requireAuth = (req, res, next) => {
    if (req.user) return next();
    return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Требуется вход' });
  };

  function startSession(res, user) {
    const { token, maxAgeSeconds } = auth.createSession(user);
    res.setHeader('Set-Cookie', sessionCookie(config.cookieName, token, maxAgeSeconds, config.cookieSecure));
  }

  app.get('/api/health', (req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    res.json({ user: auth.publicUser(req.user) });
  });

  app.post('/api/auth/register', async (req, res, next) => {
    try {
      const { email, password } = req.body ?? {};
      const user = await auth.register({ email, password });
      startSession(res, user);
      res.status(201).json({ user: auth.publicUser(user) });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/auth/login', async (req, res, next) => {
    try {
      const { email, password } = req.body ?? {};
      const user = await auth.login({ email, password });
      startSession(res, user);
      res.json({ user: auth.publicUser(user) });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    auth.destroySession(req.sessionToken);
    res.setHeader('Set-Cookie', sessionCookie(config.cookieName, '', 0, config.cookieSecure));
    res.status(204).end();
  });

  app.get('/api/notes', requireAuth, (req, res) => {
    res.json({ notes: notes.listByUser(req.user.id).map(toNote) });
  });

  app.put('/api/notes/:placeId', requireAuth, (req, res, next) => {
    try {
      const placeId = Number.parseInt(req.params.placeId, 10);
      if (!Number.isInteger(placeId) || placeId <= 0) {
        throw new AuthError('INVALID_PLACE', 400, 'Некорректный идентификатор объекта');
      }
      const body = String(req.body?.body ?? '').trim();
      if (body.length === 0) {
        throw new AuthError('EMPTY_NOTE', 400, 'Заметка не может быть пустой');
      }
      if (body.length > MAX_NOTE_LENGTH) {
        throw new AuthError('NOTE_TOO_LONG', 400, `Не длиннее ${MAX_NOTE_LENGTH} символов`);
      }
      const note = notes.upsert(req.user.id, placeId, body);
      res.json({ note: toNote(note) });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/notes/:placeId', requireAuth, (req, res) => {
    const placeId = Number.parseInt(req.params.placeId, 10);
    if (Number.isInteger(placeId) && placeId > 0) {
      notes.remove(req.user.id, placeId);
    }
    res.status(204).end();
  });

  app.get('/api/favorites', requireAuth, (req, res) => {
    res.json({ favorites: favorites.listByUser(req.user.id).map(toFavorite) });
  });

  app.put('/api/favorites/:placeId', requireAuth, (req, res, next) => {
    try {
      const placeId = parsePlaceId(req.params.placeId);
      const favorite = favorites.add(req.user.id, placeId);
      res.json({ favorite: toFavorite(favorite) });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/favorites/:placeId', requireAuth, (req, res) => {
    const placeId = Number.parseInt(req.params.placeId, 10);
    if (Number.isInteger(placeId) && placeId > 0) {
      favorites.remove(req.user.id, placeId);
    }
    res.status(204).end();
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'NOT_FOUND' });
  });

  if (distDir && existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      res.sendFile(join(distDir, 'index.html'));
    });
  }

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof AuthError) {
      return res.status(error.status).json({ error: error.code, message: error.message });
    }
    if (error?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'BAD_JSON', message: 'Некорректный JSON' });
    }
    console.error('[api]', error);
    return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Внутренняя ошибка' });
  });

  return app;
}
