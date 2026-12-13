import { useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';

// Звезда: контур в обычном состоянии, заливка — в избранном.
const STAR =
  'M8 1.8l1.85 3.75 4.15.6-3 2.93.71 4.13L8 11.24 4.29 13.2l.71-4.13-3-2.93 4.15-.6z';

export default function PlaceFavorite({ placeId }) {
  const { user, favorites, setFavorite } = useAuth();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const active = Boolean(favorites[placeId]);

  const toggle = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    setBusy(true);
    setStatus('');
    try {
      await setFavorite(placeId, !active);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="popup-favorite">
      <button
        type="button"
        className={`popup-favorite-button${active ? ' is-active' : ''}`}
        onClick={toggle}
        disabled={busy}
        aria-pressed={active}
      >
        <svg className="popup-favorite-star" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d={STAR} />
        </svg>
        {active ? 'В избранном' : 'В избранное'}
      </button>
      {status && <span className="popup-note-status">{status}</span>}
    </div>
  );
}
