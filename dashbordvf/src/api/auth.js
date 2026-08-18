import api, { TOKEN_KEY, USER_KEY } from "./client";

// Connexion unique partagee par tous les modules : POST /ddbank/login/
// (vue Knox commune, aliasee aussi sur /ddmaintoto/auth/login/ et
// /ddstock/auth/login/). Retourne { user, token, accounts, qr_code_url }.
export async function login(identifier, password) {
  const { data } = await api.post("/ddbank/login/", { identifier, password });
  if (!data?.token) {
    throw new Error("Reponse de connexion invalide (token manquant).");
  }
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user || {}));
  return data;
}

export async function logout() {
  try {
    await api.post("/auth/logout/");
  } catch {
    // best-effort : on nettoie la session locale meme si l'appel echoue
  } finally {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

// Remarque : /ddbank/login/ ne renvoie pas is_staff/is_superuser, seulement
// userType. L'autorisation reelle est de toute facon imposee cote API
// (IsRbnbAdmin etc.) ; ceci ne sert qu'a l'affichage.
export function isAdminUser(user) {
  if (!user) return false;
  const role = user.user_type || user.userType;
  return role === "admin" || !!user.is_staff || !!user.is_superuser;
}
