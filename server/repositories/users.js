// Репозиторий пользователей. Весь SQL живёт здесь: замена БД = замена этого модуля.
export function createUsersRepository(db) {
  const insert = db.prepare('INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)');
  const byEmail = db.prepare('SELECT * FROM users WHERE email = ?');
  const byId = db.prepare('SELECT * FROM users WHERE id = ?');
  const updatePassword = db.prepare('UPDATE users SET password_hash = ? WHERE id = ?');

  return {
    findByEmail(email) {
      return byEmail.get(email) ?? null;
    },
    findById(id) {
      return byId.get(id) ?? null;
    },
    create({ email, passwordHash }) {
      const result = insert.run(email, passwordHash, new Date().toISOString());
      return byId.get(result.lastInsertRowid) ?? null;
    },
    updatePassword(id, passwordHash) {
      updatePassword.run(passwordHash, id);
    },
  };
}
