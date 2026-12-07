import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { submitAuthForm } from "../services/authApi";
import { AuthContext } from "./authContext";
const STORAGE_KEY = "careerpilot-session";

function readSession() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const navigate = useNavigate();

  const authenticate = useCallback(async (path, values) => {
    const result = await submitAuthForm(path, values);
    const nextSession = { token: result.token, user: result.user };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    navigate("/app", { replace: true });
  }, [navigate]);

  const login = useCallback((values) => {
    return authenticate("login", values);
  }, [authenticate]);

  const register = useCallback((values) => {
    return authenticate("register", values);
  }, [authenticate]);

  const logout = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    navigate("/login", { replace: true });
  }, [navigate]);

  const updateUser = useCallback((user) => {
    setSession((current) => {
      if (!current) return current;
      const updated = { ...current, user };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const value = useMemo(() => ({
    token: session?.token || null,
    user: session?.user || null,
    isAuthenticated: Boolean(session?.token),
    login,
    register,
    logout,
    updateUser,
  }), [session, login, register, logout, updateUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
