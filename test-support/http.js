// Маленький HTTP-клиент для тестов: fetch + cookie без сторонних зависимостей.
export async function request(baseUrl, path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return {
    status: response.status,
    body: data,
    setCookie: response.headers.getSetCookie?.() ?? [],
  };
}

export function sessionCookie(response) {
  const [cookie] = response.setCookie;
  return cookie ? cookie.split(';')[0] : '';
}
