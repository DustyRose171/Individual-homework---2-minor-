# Архитектура — «Античная Анатолия»

Документ фиксирует структуру приложения после этапа 3: авторизация, личные заметки и избранное в SQLite, фото в карточке объекта. Требования — в [PRD.md](PRD.md), визуальный язык — в [DESIGN.md](DESIGN.md).

## 1. Общая схема

```
Браузер (React SPA)
   │  fetch /api/*, cookie HttpOnly
   ▼
Vite dev-сервер :5173  ──proxy──►  Express API :3001
                                     │
                                     ▼
                               Репозитории (SQL)
                                     │
                                     ▼
                          SQLite  data/app.db
```

- **SPA** отвечает за карту, фильтры, статистику, попапы, фото в карточке и интерфейс заметок с избранным. SQL не знает.
- **API** отвечает за пользователей, сессии, заметки и избранное.
- **SQLite** хранит только пользовательские данные. Справочник памятников (332 объекта) остаётся статическим JSON в бандле: `src/data/places.json`.

В production-режиме (`npm start`) Express сам раздаёт собранный `dist/` и API на одном порту — отдельный Vite не нужен.

## 2. Модули и ответственность

| Слой | Файл | Что делает |
|---|---|---|
| UI | `src/components/*`, `src/App.jsx` | отрисовка, вызовы API через клиент |
| Клиент API | `src/api/client.js` | единственная точка HTTP-запросов, `credentials: same-origin` |
| Состояние входа | `src/auth/AuthContext.jsx` | пользователь, заметки, избранное, вход/выход/сохранение |
| HTTP | `server/http/app.js` | маршруты, cookie, проверка Origin, коды ошибок |
| Авторизация | `server/auth/service.js` | регистрация, вход, создание и проверка сессий |
| Пароли | `server/auth/password.js` | scrypt-хеширование и проверка |
| БД | `server/db.js` | открытие SQLite, PRAGMA, миграции |
| Репозитории | `server/repositories/*.js` | весь SQL: `users`, `sessions`, `notes`, `favorites` |
| Конфигурация | `server/config.js` | чтение `.env` и переменных окружения |
| Сиды | `server/seed.js` | создание/обновление тестового пользователя |

**Правила, которые нельзя нарушать:**

1. SQL есть только в `server/repositories/`. Остальной сервер работает через методы репозиториев.
2. UI не обращается к базе и не знает схемы — только к `/api`.
3. Пароли и токены сессий не попадают в `localStorage`, `sessionStorage` или в JS-переменные дольше одного рендера. Сессия живёт в HttpOnly cookie.

## 3. Схема базы данных

Файл: `data/app.db` (путь задаётся `DB_PATH`). Режим WAL, включены внешние ключи. Миграции применяются при старте и учитываются в `schema_migrations`.

```sql
users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,   -- всегда в нижнем регистре
  password_hash TEXT    NOT NULL,          -- scrypt$N$r$p$salt$hash
  created_at    TEXT    NOT NULL           -- ISO-8601
)

sessions (
  token_hash TEXT    PRIMARY KEY,          -- sha256 от токена из cookie
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL,
  expires_at TEXT    NOT NULL
)
CREATE INDEX idx_sessions_user ON sessions(user_id);

notes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  place_id   INTEGER NOT NULL,             -- id объекта из places.json
  body       TEXT    NOT NULL,             -- 1..2000 символов
  created_at TEXT    NOT NULL,
  updated_at TEXT    NOT NULL,
  UNIQUE (user_id, place_id)
)
CREATE INDEX idx_notes_user ON notes(user_id);

favorites (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  place_id   INTEGER NOT NULL,             -- id объекта из places.json
  created_at TEXT    NOT NULL,
  PRIMARY KEY (user_id, place_id)          -- один объект — одна отметка на пользователя
)
CREATE INDEX idx_favorites_user ON favorites(user_id);
```

Связи: пользователь → сессии (1:N), пользователь → заметки (1:N), пользователь → избранное (1:N). Каждая заметка и каждая отметка избранного принадлежит ровно одному пользователю, поэтому выборка всегда идёт с `WHERE user_id = ?` — чужие данные недоступны даже при подборе `place_id`. Повторное добавление в избранное идемпотентно (`ON CONFLICT (user_id, place_id) DO NOTHING`).

## 4. API

Все ответы — JSON. Ошибки: `{ "error": "КОД", "message": "текст" }`.

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/api/health` | все | проверка живости |
| GET | `/api/auth/me` | все | `{ user: {...} \| null }` |
| POST | `/api/auth/register` | все | `{ email, password }` → 201, ставит cookie |
| POST | `/api/auth/login` | все | `{ email, password }` → 200, ставит cookie |
| POST | `/api/auth/logout` | все | удаляет сессию, чистит cookie → 204 |
| GET | `/api/notes` | вход | заметки текущего пользователя |
| PUT | `/api/notes/:placeId` | вход | `{ body }` — создать или обновить |
| DELETE | `/api/notes/:placeId` | вход | удалить заметку → 204 |
| GET | `/api/favorites` | вход | избранные объекты текущего пользователя |
| PUT | `/api/favorites/:placeId` | вход | добавить в избранное (идемпотентно) → 200 |
| DELETE | `/api/favorites/:placeId` | вход | убрать из избранного → 204 |

Коды ошибок: `400` — валидация, `401` — нет или истекла сессия, `403` — чужой Origin, `404` — неизвестный маршрут, `409` — email занят, `500` — внутренняя ошибка.

## 5. Сессии и безопасность

- Токен сессии — 32 случайных байта (`base64url`), в базе хранится только `sha256(token)`.
- Cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age` = TTL; `Secure` включается переменной `COOKIE_SECURE=true` (обязательно на VPS за HTTPS).
- TTL задаётся `SESSION_TTL_HOURS` (по умолчанию 168 часов). Просроченные сессии удаляются при обращении и фоновой уборкой раз в час.
- Пароли: scrypt (N=16384, r=8, p=1, 64 байта), соль 16 байт на пользователя. Формат хранения — `scrypt$N$r$p$salt$hash`.
- Проверка Origin для POST/PUT/DELETE: `localhost` и `127.0.0.1` считаются одним хостом.
- Избранное, как и заметки, всегда читается и пишется с `user_id` из сессии; эндпоинты не принимают чужой идентификатор пользователя, поэтому подборка одного аккаунта недоступна другому.
- Секретов в репозитории нет: `.env` в `.gitignore`, в репозитории только `.env.example`.

**Ограничения текущего этапа:** нет rate limiting, нет CSRF-токена (полагаемся на `SameSite=Lax` и проверку Origin), нет подтверждения email и восстановления пароля, локально соединение идёт по HTTP.

## 6. Основной поток

1. Пользователь открывает приложение → `GET /api/auth/me`; если cookie нет, возвращается `user: null`, интерфейс работает анонимно.
2. Вход или регистрация → API создаёт запись в `users` (при регистрации) и строку в `sessions`, браузер получает cookie.
3. Клик по маркеру → в карточке фото из датасета, тип, описание, ссылка на источник, кнопка избранного и личная заметка; `PUT /api/notes/:placeId` пишет строку с `user_id`.
4. Отметка «В избранное» → `PUT /api/favorites/:placeId`. Маркер остаётся кольцом своего типа, но становится крупнее и получает золотую восьмиконечную звезду с точкой в центре; повторное нажатие удаляет отметку.
5. Перезагрузка страницы или перезапуск приложения → cookie и строка сессии сохраняются, заметки и избранное читаются из SQLite.
6. Выход → строка сессии удаляется, cookie стирается, личные отметки исчезают с карты.
7. Истечение сессии → API отвечает `401`, клиент сбрасывает состояние и предлагает войти снова.

## 7. Переход на VPS и PostgreSQL

Порядок замены без переписывания UI:

1. **PostgreSQL вместо SQLite.** `server/db.js` и репозитории — единственное место с SQL. Нужно реализовать те же методы (`findByEmail`, `create`, `findValid`, `upsert`, `listByUser`, …) на `pg` и подключить их в `server/index.js`. Схема переносится почти дословно: `SERIAL`/`BIGSERIAL`, `TIMESTAMPTZ` вместо `TEXT`, `ON CONFLICT` уже используется.
2. **Сессии.** Таблица `sessions` переносится как есть; при нескольких инстансах её можно вынести в Redis, сохранив методы репозитория.
3. **HTTPS.** Reverse proxy (nginx/Caddy) терминирует TLS, API слушает `127.0.0.1`; включается `COOKIE_SECURE=true`, добавляется HSTS.
4. **Доверие прокси.** Для корректных `req.ip` и `X-Forwarded-*` включить `app.set('trust proxy', 1)`.
5. **Эксплуатация.** `npm ci && npm run build && npm start` под systemd/PM2, переменные окружения — в юните или `.env`, доступ к файлу БД/каталогу данных — только у сервисного пользователя, регулярный бэкап.
6. **Что усилить до публикации:** rate limiting на `/api/auth/*`, подтверждение email, восстановление пароля, логирование попыток входа.

## 8. Ограничения версии

- Один инстанс приложения, SQLite-файл на диске — горизонтальное масштабирование не поддерживается.
- Справочник памятников статичен и не редактируется из интерфейса.
- Заметка и отметка избранного привязаны к `place_id` из `places.json`; при пересборке данных идентификаторы должны сохраняться. Внешнего ключа на справочник нет — это логическая связь.
