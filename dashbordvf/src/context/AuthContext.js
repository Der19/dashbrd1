import React, { createContext, useContext, useMemo, useState } from "react";
import * as auth from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => auth.getStoredUser());
  const [token, setToken] = useState(() => auth.getStoredToken());

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: !!token,
      isAdmin: auth.isAdminUser(user),
      login: async (identifier, password) => {
        const data = await auth.login(identifier, password);
        setUser(data.user || null);
        setToken(data.token || null);
        return data;
      },
      logout: async () => {
        await auth.logout();
        setUser(null);
        setToken(null);
      },
    }),
    [user, token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
