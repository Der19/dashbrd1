import React, { createContext, useContext, useMemo, useState } from "react";
import * as biAuth from "../api/biAuth";

// Session independante de AuthContext (API dinngdonng) : l'utilisateur peut
// se connecter sur l'une, l'autre, les deux, ou aucune des deux sources.
const BiAuthContext = createContext(null);

export function BiAuthProvider({ children }) {
  const [user, setUser] = useState(() => biAuth.getStoredBiUser());
  const [token, setToken] = useState(() => biAuth.getStoredBiToken());

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: !!token,
      login: async (email, password) => {
        const data = await biAuth.biLogin(email, password);
        setUser(data.user || null);
        setToken(data.token || null);
        return data;
      },
      logout: () => {
        biAuth.biLogout();
        setUser(null);
        setToken(null);
      },
    }),
    [user, token]
  );

  return <BiAuthContext.Provider value={value}>{children}</BiAuthContext.Provider>;
}

export function useBiAuth() {
  const ctx = useContext(BiAuthContext);
  if (!ctx) throw new Error("useBiAuth must be used within BiAuthProvider");
  return ctx;
}
