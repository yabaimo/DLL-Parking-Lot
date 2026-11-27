import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/auth/me/').then(({ data }) => { if (active) setUser(data.user); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function signIn(username, password) {
    await api.get('/auth/csrf/');
    const { data } = await api.post('/auth/login/', { username, password });
    setUser(data.user);
    return data.user;
  }

  async function signUp(account) {
    await api.get('/auth/csrf/');
    const { data } = await api.post('/auth/signup/', account);
    setUser(data.user);
    return data.user;
  }

  async function signOut() {
    await api.post('/auth/logout/');
    setUser(null);
  }

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut, setUser }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
