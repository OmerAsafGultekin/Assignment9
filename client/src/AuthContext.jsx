import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { login as apiLogin, register as apiRegister } from "./api/auth.js";
import { setAuthToken, setUnauthorizedHandler } from "./api/request.js";

const STORAGE_KEY = "readinglist_session";

const AuthContext = createContext(null);

function loadStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, user: null };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.token === "string" && parsed.user) {
      return { token: parsed.token, user: parsed.user };
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return { token: null, user: null };
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [session, setSession] = useState(() => {
    const initial = loadStoredSession();
    setAuthToken(initial.token);
    return initial;
  });
  const [sessionMessage, setSessionMessage] = useState("");

  const clearSession = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuthToken(null);
    setSession({ token: null, user: null });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      setSessionMessage("Your session has expired");
      navigate("/login", { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession, navigate]);

  const login = useCallback(async (email, password) => {
    const data = await apiLogin(email, password);
    const nextSession = { token: data.token, user: data.user };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    setAuthToken(data.token);
    setSession(nextSession);
    setSessionMessage("");
    return data;
  }, []);

  const register = useCallback(
    async (email, password) => {
      await apiRegister(email, password);
      return login(email, password);
    },
    [login]
  );

  const logout = useCallback(() => {
    clearSession();
    setSessionMessage("");
    navigate("/login", { replace: true });
  }, [clearSession, navigate]);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage("");
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: session.user,
        token: session.token,
        login,
        register,
        logout,
        sessionMessage,
        clearSessionMessage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
