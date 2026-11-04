import { createContext, useCallback, useState } from 'react';
import ToastList from '../components/feedback/ToastList';

export const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const dismiss = (id) => setItems((current) => current.filter((item) => item.id !== id));
  const notify = useCallback((message, type = 'success') => {
    const id = crypto.randomUUID();
    setItems((current) => [...current.slice(-2), { id, message, type }]);
    setTimeout(() => dismiss(id), 6500);
  }, []);
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <ToastList items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}
