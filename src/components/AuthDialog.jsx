import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';

export default function AuthDialog({ open, onClose }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setBusy(false);
  }, [open, mode]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, password);
      }
      setEmail('');
      setPassword('');
      onClose();
    } catch (requestError) {
      setError(requestError.message || 'Не удалось выполнить запрос');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-backdrop" onClick={onClose}>
      <div
        className="auth-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="auth-title" className="auth-title">
          {mode === 'login' ? 'Вход' : 'Новый аккаунт'}
        </h2>
        <p className="auth-subtitle">
          {mode === 'login'
            ? 'Войди, чтобы вести личные заметки и сохранять любимые достопримечательности в избранное.'
            : 'Аккаунт нужен для заметок и избранного.'}
        </p>

        <form className="auth-form" onSubmit={submit}>
          <label className="auth-label" htmlFor="auth-email">
            Email
            <input
              id="auth-email"
              className="auth-input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              autoFocus
            />
          </label>

          <label className="auth-label" htmlFor="auth-password">
            Пароль
            <input
              id="auth-password"
              className="auth-input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={8}
              required
            />
          </label>

          {error && <p className="auth-error">{error}</p>}

          <div className="auth-actions">
            <button type="submit" className="btn btn-sm auth-submit" disabled={busy}>
              {busy ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
            </button>
            <button type="button" className="btn btn-sm" onClick={onClose}>
              Отмена
            </button>
          </div>
        </form>

        <button
          type="button"
          className="auth-switch"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login' ? 'Создать новый аккаунт' : 'У меня уже есть аккаунт'}
        </button>
      </div>
    </div>
  );
}
