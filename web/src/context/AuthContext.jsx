import { createContext } from 'react';
import { useSession } from '../hooks/useSession';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const session = useSession();
  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>;
}
