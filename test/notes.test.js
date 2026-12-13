import test from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp } from '../test-support/app.js';
import { request, sessionCookie } from '../test-support/http.js';

const PASSWORD = 'test-password-123';

async function register(app, email) {
  const response = await request(app.baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { email, password: PASSWORD },
  });
  assert.equal(response.status, 201);
  const cookie = sessionCookie(response);
  assert.ok(cookie, 'после регистрации должна прийти cookie сессии');
  return cookie;
}

async function login(app, email) {
  const response = await request(app.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email, password: PASSWORD },
  });
  assert.equal(response.status, 200);
  return sessionCookie(response);
}

test('основной сценарий: заметка сохраняется и переживает перезапуск', async (t) => {
  const app = await startTestApp();
  t.after(() => app.close());

  const cookie = await register(app, 'main@example.com');
  const body = 'Хочу вернуться к мраморной библиотеке';

  const saved = await request(app.baseUrl, '/api/notes/114', {
    method: 'PUT',
    body: { body },
    cookie,
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.note.placeId, 114);
  assert.equal(saved.body.note.body, body);
  assert.ok(Number.isFinite(Date.parse(saved.body.note.updatedAt)), 'updatedAt должен быть датой ISO');

  const beforeRestart = await request(app.baseUrl, '/api/notes', { cookie });
  assert.equal(beforeRestart.status, 200);
  assert.equal(beforeRestart.body.notes.length, 1);
  assert.equal(beforeRestart.body.notes[0].placeId, 114);

  await app.restart();

  const freshCookie = await login(app, 'main@example.com');
  const afterRestart = await request(app.baseUrl, '/api/notes', { cookie: freshCookie });
  assert.equal(afterRestart.status, 200);
  assert.equal(afterRestart.body.notes.length, 1);
  assert.equal(afterRestart.body.notes[0].placeId, 114);
  assert.equal(afterRestart.body.notes[0].body, body);
});

test('граница: 2000 символов принимаются, 2001 — отклоняется', async (t) => {
  const app = await startTestApp();
  t.after(() => app.close());

  const cookie = await register(app, 'boundary@example.com');
  const maxBody = 'я'.repeat(2000);

  const accepted = await request(app.baseUrl, '/api/notes/114', {
    method: 'PUT',
    body: { body: maxBody },
    cookie,
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.note.body.length, 2000);

  const rejected = await request(app.baseUrl, '/api/notes/114', {
    method: 'PUT',
    body: { body: `${maxBody}я` },
    cookie,
  });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.body.error, 'NOTE_TOO_LONG');

  // Отклонённая запись не должна затереть уже сохранённую заметку.
  const stored = await request(app.baseUrl, '/api/notes', { cookie });
  assert.equal(stored.body.notes.length, 1);
  assert.equal(stored.body.notes[0].body.length, 2000);
});

test('ошибки: пустая заметка и запрос без входа отклоняются', async (t) => {
  const app = await startTestApp();
  t.after(() => app.close());

  const anonymousList = await request(app.baseUrl, '/api/notes');
  assert.equal(anonymousList.status, 401);
  assert.equal(anonymousList.body.error, 'UNAUTHORIZED');

  const anonymousSave = await request(app.baseUrl, '/api/notes/114', {
    method: 'PUT',
    body: { body: 'Без входа' },
  });
  assert.equal(anonymousSave.status, 401);

  const cookie = await register(app, 'errors@example.com');

  const empty = await request(app.baseUrl, '/api/notes/114', {
    method: 'PUT',
    body: { body: '   ' },
    cookie,
  });
  assert.equal(empty.status, 400);
  assert.equal(empty.body.error, 'EMPTY_NOTE');

  const invalidPlace = await request(app.baseUrl, '/api/notes/abc', {
    method: 'PUT',
    body: { body: 'Некорректный объект' },
    cookie,
  });
  assert.equal(invalidPlace.status, 400);
  assert.equal(invalidPlace.body.error, 'INVALID_PLACE');
});
