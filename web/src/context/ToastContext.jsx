import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const dismiss = (id) => setItems((current) => current.filter((item) => item.id !== id));
  const notify = useCallback((message, type = 'success') => {
    const id = crypto.randomUUID();
    setItems((current) => [...current.slice(-2), { id, message, type }]);
    setTimeout(() => dismiss(id), 6500);
  }, []);
  return <ToastContext.Provider value={notify}>
    {children}
    <div className="toasts" aria-live="polite">{items.map((item) => <div key={item.id} className={`toast ${item.type}`} role="status">
      {item.type === 'success' ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />}
      <span>{item.message}</span><button type="button" onClick={() => dismiss(item.id)} aria-label="Cerrar aviso"><X size={16} /></button>
    </div>)}</div>
  </ToastContext.Provider>;
}
