import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as authService from "../services/authService";
import { setCsrfToken, setUnauthorizedHandler } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session after a page refresh.
  useEffect(() => {
    authService
      .me()
      .then(({ user: current, csrf_token }) => {
        setCsrfToken(csrf_token);
        setUser(current);
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  // If any request gets a 401 later (session expired), go back to logged-out state.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setCsrfToken(null);
      setUser(null);
    });
  }, []);

  const startSession = useCallback(({ user: current, csrf_token }) => {
    setCsrfToken(csrf_token);
    setUser(current);
  }, []);

  const login = useCallback(
    async (credentials) => startSession(await authService.login(credentials)),
    [startSession]
  );
  const register = useCallback(
    async (payload) => startSession(await authService.register(payload)),
    [startSession]
  );
  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setCsrfToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, setUser }),
    [user, loading, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
