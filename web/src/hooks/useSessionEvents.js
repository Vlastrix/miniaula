import { useEffect } from 'react';
import {
  storedSession,
  SESSION_STORAGE_KEY,
  SESSION_INVALIDATED_EVENT,
} from '../services/sessionStorage';

export function useSessionEvents({ acceptSession, setSession, setLoading, setError }) {
  useEffect(() => {
    const clear = () => acceptSession(null);
    const storage = (event) => {
      if (event.key !== SESSION_STORAGE_KEY && event.key !== null) return;
      const next = storedSession();
      setLoading(Boolean(next));
      setError(null);
      setSession(next);
    };
    window.addEventListener(SESSION_INVALIDATED_EVENT, clear);
    window.addEventListener('storage', storage);
    return () => {
      window.removeEventListener(SESSION_INVALIDATED_EVENT, clear);
      window.removeEventListener('storage', storage);
    };
  }, [acceptSession, setSession, setLoading, setError]);
}
