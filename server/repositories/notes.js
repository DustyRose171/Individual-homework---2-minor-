// Репозиторий заметок пользователя. Каждая запись привязана к user_id,
// поэтому доступ к чужим данным невозможен даже при подборе placeId.
export function createNotesRepository(db) {
  const list = db.prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC');
  const findOne = db.prepare('SELECT * FROM notes WHERE user_id = ? AND place_id = ?');
  const upsert = db.prepare(`
    INSERT INTO notes (user_id, place_id, body, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (user_id, place_id)
    DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at
  `);
  const remove = db.prepare('DELETE FROM notes WHERE user_id = ? AND place_id = ?');

  return {
    listByUser(userId) {
      return list.all(userId);
    },
    get(userId, placeId) {
      return findOne.get(userId, placeId) ?? null;
    },
    upsert(userId, placeId, body) {
      const now = new Date().toISOString();
      upsert.run(userId, placeId, body, now, now);
      return findOne.get(userId, placeId) ?? null;
    },
    remove(userId, placeId) {
      remove.run(userId, placeId);
    },
  };
}
