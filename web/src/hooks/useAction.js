import { useRef, useState } from 'react';
import { useToast } from '../context/ToastContext';

export function useAction() {
  const notify = useToast();
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function run(task, message) {
    if (running.current) return null;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await task();
      if (message) notify(message);
      return result ?? true;
    } catch (failure) {
      setError(failure);
      notify(failure.message, 'error');
      return null;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error };
}
