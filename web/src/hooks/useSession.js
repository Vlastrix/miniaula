import { useCallback, useState } from 'react';
import { api } from '../services/api';
import { saveSession, storedSession } from '../services/sessionStorage';
import { useSessionEvents } from './useSessionEvents';
import { useSessionValidation } from './useSessionValidation';

export function useSession() {
  const [session, setSession] = useState(storedSession);
  const [loading, setLoading] = useState(Boolean(session));
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);
  const acceptSession = useCallback((next) => {
    saveSession(next);
    setSession(next);
    setError(null);
    setLoading(false);
  }, []);
  const retry = useCallback(() => setVersion((current) => current + 1), []);

  useSessionEvents({ acceptSession, setSession, setLoading, setError });
  useSessionValidation({ session, version, setSession, setLoading, setError });

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      acceptSession(null);
    }
  }, [acceptSession]);

  return { user: session?.user, loading, error, retry, acceptSession, logout };
}
