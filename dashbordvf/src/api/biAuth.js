import biApi, { BI_TOKEN_KEY, BI_USER_KEY } from "./biClient";

export async function biLogin(email, password) {
  const { data } = await biApi.post("/analytiques/auth/login/", { email, password });
  if (!data?.token) {
    throw new Error("Reponse de connexion invalide (token manquant).");
  }
  localStorage.setItem(BI_TOKEN_KEY, data.token);
  localStorage.setItem(BI_USER_KEY, JSON.stringify(data.user || {}));
  return data;
}

export function biLogout() {
  localStorage.removeItem(BI_TOKEN_KEY);
  localStorage.removeItem(BI_USER_KEY);
}

export function getStoredBiUser() {
  try {
    const raw = localStorage.getItem(BI_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getStoredBiToken() {
  return localStorage.getItem(BI_TOKEN_KEY);
}
