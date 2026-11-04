import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function ToastList({ items, onDismiss }) {
  return (
    <div className="toasts" aria-live="polite">
      {items.map((item) => (
        <div key={item.id} className={`toast ${item.type}`} role="status">
          {item.type === 'success' ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />}
          <span>{item.message}</span>
          <button type="button" onClick={() => onDismiss(item.id)} aria-label="Cerrar aviso">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
