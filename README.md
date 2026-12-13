# Античная Анатолия

Интерактивная карта греческих и римских памятников Турции: 332 объекта, фильтр по типу, попапы, статистика по регионам. С этапа 2 добавлены аккаунты и личные заметки к памятникам — они хранятся в SQLite и переживают перезапуск. С этапа 3 — личное избранное, отмеченное на карте, и фото в карточке объекта.

Документы: [PRD.md](PRD.md) — требования, сценарии и раздел о данных, [ARCHITECTURE.md](ARCHITECTURE.md) — устройство, схема базы и путь на VPS, [DESIGN.md](DESIGN.md) — оформление и tone of voice, [AGENTS.md](AGENTS.md) — правила запуска, особенности и ритуалы, [BOOTSTRAP.md](BOOTSTRAP.md) — переход на Bootstrap.

## Запуск и тесты

Нужен Node.js 23.4+ (проверено на 26.13.0): встроенный `node:sqlite` появился в 22 только с флагом `--experimental-sqlite`. В этом окружении Node лежит в `C:\Program Files\nodejs`, но не в PATH:

```powershell
cd C:\Users\Arina\Documents\GitHub\Individual-homework---2-minor-
$env:PATH = "C:\Program Files\nodejs;$env:PATH"

npm install

# 1. Настроить окружение
Copy-Item .env.example .env
# откройте .env и задайте SEED_PASSWORD — свой пароль для тестового входа

# 2. Создать тестового пользователя (пароль берётся из .env)
npm run seed

# 3. Запустить приложение (API + интерфейс одной командой)
npm run dev
```

Открыть <http://localhost:5173>, нажать **«Войти»**, ввести `SEED_EMAIL` и `SEED_PASSWORD` из `.env`. Новые аккаунты создаются там же кнопкой «Создать новый аккаунт».

> `.env` содержит пароль и в репозиторий не попадает. В git хранится только `.env.example` с заглушкой.

### Тесты

```powershell
npm test
```

Тесты не требуют запущенного `npm run dev`: они поднимают приложение на временной БД и не трогают `data/app.db`. Проверить production-сборку можно командой `npm run build`.

## Скрипты

| Команда | Что делает |
|---|---|
| `npm run dev` | API на `:3001` + Vite на `:5173` (Vite проксирует `/api`) |
| `npm run dev:api` | только API |
| `npm run dev:web` | только фронтенд (без API работать не будет) |
| `npm run build` | сборка `dist/` |
| `npm start` | production-режим: API раздаёт `dist/` и `/api` на одном порту |
| `npm test` | API-тесты на `node:test`: сохранение заметки, границы, ошибки |
| `npm run seed` | создать тестового пользователя или сменить ему пароль |
| `npm run data` | пересобрать `src/data/places.json` из CSV |
| `npm run db:snapshot` | согласованный снимок `data/app.db` в `data/snapshots/` |
| `npm run db:view` | снимок базы + запуск DB Browser for SQLite на нём |

## Где хранятся данные

- **Пользователи, сессии, заметки, избранное** — SQLite-файл `data/app.db` (путь меняется переменной `DB_PATH`). Режим WAL, рядом лежат `app.db-wal` и `app.db-shm`.
- **Справочник памятников** — статический `src/data/places.json`, в базу не пишется.
- **Сессия** — HttpOnly cookie `anatolia_session`; в `localStorage` не хранится ничего.

Проверка сохранности: войдите, отметьте объект избранным и сохраните заметку, перезагрузите страницу (или перезапустите `npm run dev`) — звёздочка на маркере и текст останутся.

Сброс базы: остановить приложение, удалить `data/app.db*`, выполнить `npm run seed`.

Резервная копия: остановить приложение и скопировать `data/app.db` (вместе с `-wal`, если копируете на ходу).

### Просмотр базы в DB Browser for SQLite

Портативная сборка (без установки) лежит в `.tools/db-browser/`; в git она не попадает — это ~49 МБ чужих бинарников (архив 20 МБ). Если папки нет, скачайте [DB.Browser.for.SQLite-v3.13.1-win64.zip](https://github.com/sqlitebrowser/sqlitebrowser/releases/download/v3.13.1/DB.Browser.for.SQLite-v3.13.1-win64.zip) и распакуйте так, чтобы получился `.tools/db-browser/DB Browser for SQLite.exe`.

Открыть: двойной клик по `open-db.cmd` в корне проекта или `npm run db:view`. Сначала делается согласованный снимок живой базы (`data/snapshots/anatolia-<дата>.db`), потом он открывается в DB Browser. Сервер останавливать не нужно, а правки в снимке не затрагивают рабочую базу. В снимке видны все таблицы: `users` (без паролей — только хеши), `sessions` (только sha256 токена), `notes`, `favorites`.

Только снимок, без запуска GUI: `npm run db:snapshot`, свой путь — `npm run db:snapshot -- --out D:\tmp\db.db`. Снимки копятся в `data/snapshots/` (хранятся последние 20, в git не попадают), режим журнала переведён из WAL в обычный, поэтому рядом не остаются `-wal`/`-shm` и файл можно просто скопировать.

## Источник данных

Справочник памятников построен на открытом датасете Kaggle [«Map of the Ancient Greek and Roman Sites in Turkey»](https://www.kaggle.com/datasets/ocaktan/map-of-the-ancient-greek-and-roman-sites-in-turkey) (автор — Sinan Ocaktan, опубликован в 2021 году, лицензия указана как Unknown).

- **Что внутри:** древние памятники Турции, собранные веб-скрейпингом списков Википедии, — название, тип (греческий, римский, смешанный), координаты, краткое описание из Википедии и ссылка на изображение с Wikimedia Commons.
- **Исходный файл:** `data/source/AncientSitesinTurkey.csv` (375 строк, 238 КБ).
- **Пересборка:** `npm run data` читает CSV и пишет `src/data/places.json`; строки без координат и с неизвестным типом отбрасываются, остаётся 332 объекта.
- **Идентификаторы:** `id` присваивается по порядку и должен сохраняться — к нему привязаны заметки и избранное.
- **Атрибуция:** описания и изображения принадлежат Википедии и авторам файлов Wikimedia Commons; в карточке объекта есть ссылка «Источник».

## Структура

```
src/
  App.jsx                 карта, фильтры, состояние диалога входа
  api/client.js           HTTP-клиент /api (сессия в cookie)
  auth/AuthContext.jsx    пользователь, заметки, избранное, вход/выход
  place-photo.js          выбор фото из датасета и приведение ссылки к стандартному размеру
  components/
    MapView.jsx           Leaflet, маркеры (обычные и избранные), попапы
    ResetViewControl.jsx  кнопка «Вернуть обзор Турции» под кнопками масштаба
    PlaceNote.jsx         личная заметка в попапе
    PlaceFavorite.jsx     кнопка «В избранное» в карточке
    PlacePhoto.jsx        фото в карточке с фолбэком
    AuthDialog.jsx        вход и регистрация
    ConfirmDialog.jsx     подтверждение выхода из аккаунта
    AccountBar.jsx        отдельный свиток под панелью: «Войти» / email + «Выйти»
    Filters.jsx, StatsPanel.jsx, Legend.jsx, Compass.jsx
  data/places.json        справочник объектов
  styles.css              токены DESIGN.md и оформление

server/
  index.js                запуск: конфиг → БД → сервисы → HTTP
  config.js               переменные окружения
  db.js                   SQLite, PRAGMA, миграции
  seed.js                 тестовый пользователь
  auth/password.js        scrypt
  auth/service.js         регистрация, вход, сессии
  http/app.js             маршруты и cookie
  repositories/           весь SQL: users, sessions, notes, favorites

scripts/
  dev.mjs                 параллельный запуск API и Vite
  build-data.mjs          CSV → JSON
  db-snapshot.mjs         снимок базы для просмотра и бэкапа
  db-view.mjs             снимок + DB Browser for SQLite
  check-ui.mjs            проверка интерфейса в headless Edge: маркеры, фильтр, попап
  check-console.mjs       ошибки и исключения в консоли браузера
  screenshot.mjs          скриншот страницы заданного размера
  probe.mjs               разовое JS-выражение на открытой странице через DevTools

test/
  notes.test.js           API-тесты: заметка, граница 2000/2001, ошибки
test-support/
  app.js                  временная БД и запуск приложения для тестов
  http.js                 fetch-клиент с cookie для тестов

open-db.cmd               двойной клик: снимок базы и просмотр в DB Browser
.tools/                   портативный DB Browser for SQLite (в git не попадает)
screenshots/              скриншоты проверок (в git не попадает)
```

## Проверки

Быстрые API-тесты — `npm test`: встроенный `node:test`, временная БД в `os.tmpdir()`, без браузера, dev-сервера и `.env`. В GitHub Actions на push и pull request workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) запускает `npm ci` и `npm test` на Node 24. Интерфейс и консоль проверяются в headless Edge с отладочным портом 9222 скриптами `scripts/check-ui.mjs`, `scripts/check-console.mjs`, `scripts/screenshot.mjs` и `scripts/probe.mjs`; пошаговый порядок — в [AGENTS.md](AGENTS.md#как-проверить-руками).

## Переменные окружения

| Переменная | По умолчанию | Назначение |
|---|---|---|
| `PORT` | `3001` | порт API |
| `HOST` | `127.0.0.1` | адрес API |
| `DB_PATH` | `data/app.db` | файл SQLite |
| `SESSION_TTL_HOURS` | `168` | срок жизни сессии |
| `COOKIE_SECURE` | `false` | `true` только за HTTPS |
| `COOKIE_NAME` | `anatolia_session` | имя cookie |
| `DEV_ORIGIN` | `http://localhost:5173` | разрешённый Origin фронтенда |
| `SEED_EMAIL` / `SEED_PASSWORD` | — | тестовый пользователь для `npm run seed` |

Все переменные перечислены в [.env.example](.env.example); реальных паролей и других секретов там нет.

## Ограничения

- Нет rate limiting, подтверждения email и восстановления пароля — см. [ARCHITECTURE.md](ARCHITECTURE.md#5-сессии-и-безопасность).
- Смена пароля — только через `npm run seed` с новым `SEED_PASSWORD` (обновляет существующего пользователя).
- Маркеры не кластеризуются; описания объектов на английском; попап показывает первые ~300 знаков.
- Фото в карточке есть у 188 из 332 объектов: у 46 нет `image_url`, остальные ссылки ведут на служебные заглушки и пропускаются. Wikimedia отдаёт только стандартные ширины превью, поэтому ссылки датасета приводятся к 500 px; без интернета блок фото не выводится.
- Оформление по DESIGN.md: шрифты грузятся с Google Fonts, без интернета останется системный серифный запасной вариант.
