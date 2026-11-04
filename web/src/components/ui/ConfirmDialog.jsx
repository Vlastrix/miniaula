import { useEffect, useRef } from 'react';
import { Button } from './Button';
import { ErrorBox } from './ErrorBox';

export default function ConfirmDialog({ title, children, busy, error, onClose, onConfirm }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirmation-title"
      className="confirmation-dialog panel"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <h2 id="confirmation-title">{title}</h2>
      <p className="muted my-5">{children}</p>
      <ErrorBox error={error} />
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <Button className="btn-secondary" type="button" disabled={busy} onClick={onClose} autoFocus>
          Cancelar
        </Button>
        <Button className="btn-danger" type="button" busy={busy} onClick={onConfirm}>
          Confirmar eliminación
        </Button>
      </div>
    </dialog>
  );
}
