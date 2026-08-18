import axios from "axios";

// Dashboard multi-modules : une seule connexion (token Knox) qui fonctionne
// sur tous les modules (ddmaintoto, ddstock, rbnb...) car knox.auth.TokenAuthentication
// est active par defaut sur l'API, y compris sur les endpoints admin de rbnb qui
// restreignent explicitement l'authentification a Knox (Authorization: Token <t>).
export const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL || "http://api-dinngdonng.madjindo.com:9000";

export const TOKEN_KEY = "dashbordvf_token";
export const USER_KEY = "dashbordvf_user";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// Normalise une reponse liste : la plupart des viewsets de l'API ne sont pas
// pagines (renvoient un tableau brut) mais certains peuvent l'etre (DRF
// PageNumberPagination -> { count, results }).
export function unwrapList(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.results)) return data.results;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
}

export default api;
