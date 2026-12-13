import { useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';

// Отдельный блок аккаунта под панелью: золотой свиток с валами по краям.
export default function AccountBar({ onOpenAuth }) {
  const { user, logout } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const confirmLogout = async () => {
    setConfirmOpen(false);
    await logout();
  };

  return (
    <>
      <div className="account-block">
        <span className="account-block-roll account-block-roll-left" aria-hidden="true" />
        <span className="account-block-roll account-block-roll-right" aria-hidden="true" />
        <div className="account-block-body">
          {user ? (
            <>
              <span className="account-email" title={user.email}>
                {user.email}
              </span>
              <button type="button" className="btn btn-sm btn-logout" onClick={() => setConfirmOpen(true)}>
                Выйти
              </button>
            </>
          ) : (
            <>
              <span className="account-hint">Войди в аккаунт и отправься в свое уникальное путешествие!</span>
              <button type="button" className="btn btn-sm" onClick={onOpenAuth}>
                Войти
              </button>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Выйти из аккаунта?"
        text="Заметки и избранное останутся в базе - их можно будет открыть, когда вернешься."
        confirmLabel="Выйти"
        onConfirm={confirmLogout}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
