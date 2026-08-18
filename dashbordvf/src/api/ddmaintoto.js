import api, { unwrapList } from "./client";

// Base path: /ddmaintoto/  (voir ddmaintoto/urls.py)
export async function fetchVehicules() {
  const { data } = await api.get("/ddmaintoto/vehicules/");
  return unwrapList(data);
}

export async function fetchOrdresTravail() {
  const { data } = await api.get("/ddmaintoto/ordres-travail/");
  return unwrapList(data);
}

export async function fetchAlertes() {
  const { data } = await api.get("/ddmaintoto/alertes/");
  return unwrapList(data);
}

export async function fetchCouts() {
  const { data } = await api.get("/ddmaintoto/couts/");
  return unwrapList(data);
}

export async function fetchRechargesCarburant() {
  const { data } = await api.get("/ddmaintoto/carburant/recharges/");
  return unwrapList(data);
}

export async function fetchControlesSecurite() {
  const { data } = await api.get("/ddmaintoto/controles-securite/");
  return unwrapList(data);
}

export async function fetchChauffeurs() {
  const { data } = await api.get("/ddmaintoto/chauffeurs/");
  return unwrapList(data);
}
