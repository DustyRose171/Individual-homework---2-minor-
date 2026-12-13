// Репозиторий избранного. Как и заметки, записи привязаны к user_id:
// чужая подборка недоступна, даже если знать place_id.
export function createFavoritesRepository(db) {
  const list = db.prepare('SELECT * FROM favorites WHERE user_id = ? ORDER BY created_at DESC');
  const findOne = db.prepare('SELECT * FROM favorites WHERE user_id = ? AND place_id = ?');
  const insert = db.prepare(`
    INSERT INTO favorites (user_id, place_id, created_at)
    VALUES (?, ?, ?)
    ON CONFLICT (user_id, place_id) DO NOTHING
  `);
  const remove = db.prepare('DELETE FROM favorites WHERE user_id = ? AND place_id = ?');

  return {
    listByUser(userId) {
      return list.all(userId);
    },
    add(userId, placeId) {
      insert.run(userId, placeId, new Date().toISOString());
      return findOne.get(userId, placeId) ?? null;
    },
    remove(userId, placeId) {
      remove.run(userId, placeId);
    },
  };
}
