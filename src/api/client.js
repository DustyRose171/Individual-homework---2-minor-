// Клиент API. Единственная точка общения UI с сервером.
// Сессия живёт в HttpOnly cookie, поэтому здесь нет ни токенов, ни localStorage.
const BASE = '/api';

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message || code || 'Ошибка запроса');
    this.status = status;
    this.code = code;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) return null;

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(response.status, data?.error, data?.message);
  }
  return data;
}

export const api = {
  me: () => request('/auth/me'),
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  register: (email, password) => request('/auth/register', { method: 'POST', body: { email, password } }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  listNotes: () => request('/notes'),
  saveNote: (placeId, body) => request(`/notes/${placeId}`, { method: 'PUT', body: { body } }),
  deleteNote: (placeId) => request(`/notes/${placeId}`, { method: 'DELETE' }),
  listFavorites: () => request('/favorites'),
  addFavorite: (placeId) => request(`/favorites/${placeId}`, { method: 'PUT' }),
  removeFavorite: (placeId) => request(`/favorites/${placeId}`, { method: 'DELETE' }),
};
