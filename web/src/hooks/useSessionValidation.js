import { useEffect } from 'react';
import { api } from '../services/api';
import { storedSession, saveSession } from '../services/sessionStorage';

export function useSessionValidation({ session, version, setSession, setLoading, setError }) {
  useEffect(() => {
    let active = true;
    const token = session?.token;
    if (!token) {
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    api
      .me()
      .then((user) => {
        if (active && storedSession()?.token === token) {
          const next = { user, token };
          saveSession(next);
          setSession(next);
        }
      })
      .catch((failure) => {
        if (active && failure.status !== 401) setError(failure);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session?.token, version, setSession, setLoading, setError]);
}
