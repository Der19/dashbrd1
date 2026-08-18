import api, { unwrapList } from "./client";

// Base path: /ddstock/  (voir ddstock/urls.py)
export async function fetchProduits() {
  const { data } = await api.get("/ddstock/produits/");
  return unwrapList(data);
}

export async function fetchMouvements() {
  const { data } = await api.get("/ddstock/mouvements/");
  return unwrapList(data);
}

export async function fetchFournisseurs() {
  const { data } = await api.get("/ddstock/fournisseurs/");
  return unwrapList(data);
}

export async function fetchEntrepots() {
  const { data } = await api.get("/ddstock/entrepots/");
  return unwrapList(data);
}

export async function fetchMachines() {
  const { data } = await api.get("/ddstock/machines/");
  return unwrapList(data);
}

export async function fetchMachineMovements() {
  const { data } = await api.get("/ddstock/machine-movements/");
  return unwrapList(data);
}

export async function fetchProductions() {
  const { data } = await api.get("/ddstock/productions/");
  return unwrapList(data);
}
