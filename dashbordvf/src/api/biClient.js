import axios from "axios";

// Deuxieme source de donnees : module Django "analytiques" (Ventes &
// Commandes / Usine, base MADJINDO3), servi par la meme API dinngdonng mais
// avec son propre systeme d'authentification (JWT independant) - deux
// sessions distinctes, voir dashbordvf : deux formulaires de connexion.
export const BI_API_BASE_URL =
  process.env.REACT_APP_BI_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  "http://api-dinngdonng.madjindo.com:9000";

export const BI_TOKEN_KEY = "dashbordvf_bi_token";
export const BI_USER_KEY = "dashbordvf_bi_user";

const biApi = axios.create({
  baseURL: BI_API_BASE_URL,
  timeout: 20000,
});

biApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(BI_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

biApi.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem(BI_TOKEN_KEY);
      localStorage.removeItem(BI_USER_KEY);
    }
    return Promise.reject(error);
  }
);

export default biApi;
