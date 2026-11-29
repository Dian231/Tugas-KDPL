import { createContext, useContext, useEffect, useState } from 'react';
import { api, setCsrfToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Saat halaman dibuka, cek apakah sesi masih aktif dan ambil CSRF token
  useEffect(() => {
    api
      .me()
      .then((d) => {
        setUser(d.user);
        if (d.csrf_token) setCsrfToken(d.csrf_token);
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password, portal) => {
    const d = await api.login(email, password, portal);
    setUser(d.user);
    if (d.csrf_token) setCsrfToken(d.csrf_token);
    return d.user;
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
    setCsrfToken('');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
