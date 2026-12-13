// Репозиторий сессий. В базе хранится только SHA-256 от токена,
// поэтому утечка файла БД не даёт готовых cookie.
export function createSessionsRepository(db) {
  const insert = db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
  );
  const findByHash = db.prepare('SELECT * FROM sessions WHERE token_hash = ?');
  const deleteByHash = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
  const deleteExpired = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
  const deleteByUser = db.prepare('DELETE FROM sessions WHERE user_id = ?');

  return {
    create({ tokenHash, userId, expiresAt }) {
      const createdAt = new Date().toISOString();
      insert.run(tokenHash, userId, createdAt, expiresAt);
    },
    findValid(tokenHash, now = new Date().toISOString()) {
      const session = findByHash.get(tokenHash);
      if (!session) return null;
      if (session.expires_at <= now) {
        deleteByHash.run(tokenHash);
        return null;
      }
      return session;
    },
    remove(tokenHash) {
      deleteByHash.run(tokenHash);
    },
    removeExpired(now = new Date().toISOString()) {
      deleteExpired.run(now);
    },
    removeForUser(userId) {
      deleteByUser.run(userId);
    },
  };
}
