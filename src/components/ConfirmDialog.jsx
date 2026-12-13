import { useEffect } from 'react';
import { createPortal } from 'react-dom';

// Подтверждение действия: то же оформление, что у диалога входа.
// Портал нужен, чтобы диалог не обрезался попапом Leaflet и его transform-слоями.
export default function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return createPortal(
    <div className="auth-backdrop" onClick={onCancel}>
      <div
        className="auth-card confirm-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="confirm-title" className="auth-title">
          {title}
        </h2>
        {text && <p className="auth-subtitle">{text}</p>}
        <div className="auth-actions confirm-actions">
          <button type="button" className="btn btn-sm auth-submit" onClick={onConfirm}>
            {confirmLabel}
          </button>
          <button type="button" className="btn btn-sm" onClick={onCancel}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
