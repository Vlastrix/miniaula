import { createContext, useCallback, useEffect, useState } from 'react';
import { api, saveSession, storedSession } from '../services/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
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

  useEffect(() => {
    const clear = () => acceptSession(null);
    const storage = (event) => {
      if (event.key !== 'miniaula.session' && event.key !== null) return;
      const next = storedSession();
      setLoading(Boolean(next));
      setError(null);
      setSession(next);
    };
    window.addEventListener('miniaula:unauthorized', clear);
    window.addEventListener('storage', storage);
    return () => {
      window.removeEventListener('miniaula:unauthorized', clear);
      window.removeEventListener('storage', storage);
    };
  }, [acceptSession]);

  useEffect(() => {
    let active = true;
    const token = session?.token;
    if (!token) { setLoading(false); setError(null); return; }
    setLoading(true);
    setError(null);
    api.me().then((user) => {
      if (active && storedSession()?.token === token) {
        const next = { user, token };
        saveSession(next);
        setSession(next);
      }
    }).catch((failure) => {
      if (active && failure.status !== 401) setError(failure);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session?.token, version]);

  const logout = useCallback(async () => {
    try { await api.logout(); } finally { acceptSession(null); }
  }, [acceptSession]);

  return <AuthContext.Provider value={{ user: session?.user, loading, error, retry, acceptSession, logout }}>{children}</AuthContext.Provider>;
}
