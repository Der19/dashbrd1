import biApi from "./biClient";

// Module Django "analytiques", monte sous /analytiques/ sur la meme API
// dinngdonng (voir analytiques/urls.py) - routes Django avec slash final.
const BASE = "/analytiques";

// Ventes & Commandes
export const fetchVentesDistribution = () => biApi.get(`${BASE}/ventes/distribution/`).then((r) => r.data);
export const fetchVentesClients = () => biApi.get(`${BASE}/ventes/clients/`).then((r) => r.data);
export const fetchVentesAppels = () => biApi.get(`${BASE}/ventes/appels/`).then((r) => r.data);
export const fetchVentesCommandesAgent = () => biApi.get(`${BASE}/ventes/commandes-agent/`).then((r) => r.data);
export const fetchVentesAffectations = () => biApi.get(`${BASE}/ventes/affectations/`).then((r) => r.data);

// Usine
export const fetchUsineChargement = () => biApi.get(`${BASE}/usine/chargement/`).then((r) => r.data);
export const fetchUsineRetour = () => biApi.get(`${BASE}/usine/retour/`).then((r) => r.data);
export const fetchUsineProduction = () => biApi.get(`${BASE}/usine/production/`).then((r) => r.data);
export const fetchUsineMouvements = () => biApi.get(`${BASE}/usine/mouvements/`).then((r) => r.data);
export const fetchUsineFournitures = () => biApi.get(`${BASE}/usine/fournitures/`).then((r) => r.data);
export const fetchUsineVehicules = () => biApi.get(`${BASE}/usine/vehicules/`).then((r) => r.data);
