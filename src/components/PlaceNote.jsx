import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';

export default function PlaceNote({ placeId }) {
  const { user, notes, saveNote, deleteNote } = useAuth();
  const existing = notes[placeId];
  const [value, setValue] = useState(existing?.body ?? '');
  const [status, setStatus] = useState('');

  useEffect(() => {
    setValue(existing?.body ?? '');
  }, [placeId, existing?.body]);

  useEffect(() => {
    setStatus('');
  }, [placeId]);

  if (!user) {
    return (
      <p className="popup-note-hint">
        Войди, чтобы оставить личную заметку и добавить достопримечательность в избранное.
      </p>
    );
  }

  const save = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!value.trim()) return;
    try {
      await saveNote(placeId, value);
      setStatus('Сохранено');
    } catch (error) {
      setStatus(error.message);
    }
  };

  const remove = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    try {
      await deleteNote(placeId);
      setValue('');
      setStatus('Удалено');
    } catch (error) {
      setStatus(error.message);
    }
  };

  return (
    <form className="popup-note" onSubmit={save} onClick={(event) => event.stopPropagation()}>
      <label className="popup-note-label" htmlFor={`note-${placeId}`}>
        Личная заметка
      </label>
      <textarea
        id={`note-${placeId}`}
        className="popup-note-input"
        rows={3}
        maxLength={2000}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Что запомнить об этом месте"
      />
      <div className="popup-note-actions">
        <button type="submit" className="btn btn-sm">
          Сохранить
        </button>
        {existing && (
          <button type="button" className="btn btn-sm" onClick={remove}>
            Удалить
          </button>
        )}
        {status && <span className="popup-note-status">{status}</span>}
      </div>
    </form>
  );
}
