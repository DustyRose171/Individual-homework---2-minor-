import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';

const MAX_NOTE_LENGTH = 2000;
const SUCCESS_TIMEOUT_MS = 4000;

export default function PlaceNote({ placeId }) {
  const { user, notes, saveNote, deleteNote } = useAuth();
  const existing = notes[placeId];
  const [value, setValue] = useState(existing?.body ?? '');
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    setValue(existing?.body ?? '');
  }, [placeId, existing?.body]);

  useEffect(() => {
    setStatus(null);
    setSaving(false);
    setConfirmOpen(false);
  }, [placeId]);

  // «Сохранено» и «Удалено» гаснут сами, ошибка остаётся до следующей попытки.
  useEffect(() => {
    if (status?.kind !== 'success') return undefined;
    const timer = setTimeout(() => setStatus(null), SUCCESS_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [status]);

  if (!user) {
    return (
      <p className="popup-note-hint">
        Войди, чтобы оставить личную заметку и добавить достопримечательность в избранное.
      </p>
    );
  }

  const trimmed = value.trim();
  const dirty = trimmed !== (existing?.body ?? '');
  const canSave = trimmed.length > 0 && dirty && !saving;

  const save = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!canSave) return;
    setSaving(true);
    try {
      await saveNote(placeId, value);
      setStatus({ kind: 'success', text: 'Сохранено' });
    } catch (error) {
      setStatus({ kind: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setConfirmOpen(false);
    try {
      await deleteNote(placeId);
      setValue('');
      setStatus({ kind: 'success', text: 'Удалено' });
    } catch (error) {
      setStatus({ kind: 'error', text: error.message });
    }
  };

  return (
    <>
      <form className="popup-note" onSubmit={save} onClick={(event) => event.stopPropagation()}>
        <label className="popup-note-label" htmlFor={`note-${placeId}`}>
          <span>Личная заметка</span>
          <span className="popup-note-counter">
            {value.length} / {MAX_NOTE_LENGTH}
          </span>
        </label>
        <textarea
          id={`note-${placeId}`}
          className="popup-note-input"
          rows={3}
          maxLength={MAX_NOTE_LENGTH}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Что запомнить об этом месте"
        />
        <div className="popup-note-actions">
          <button type="submit" className="btn btn-sm" disabled={!canSave}>
            {saving ? 'Сохраняю…' : 'Сохранить'}
          </button>
          {existing && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setConfirmOpen(true);
              }}
            >
              Удалить
            </button>
          )}
          {status && (
            <span className={`popup-note-status popup-note-status--${status.kind}`}>{status.text}</span>
          )}
        </div>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        title="Удалить заметку?"
        text="Текст пропадёт, восстановить его не получится."
        confirmLabel="Удалить"
        onConfirm={remove}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
