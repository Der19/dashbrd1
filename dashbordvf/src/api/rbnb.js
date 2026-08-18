import api, { unwrapList } from "./client";

// Base path: /rbnb/  (voir rbnb/urls.py)
export async function fetchAdminDashboard() {
  const { data } = await api.get("/rbnb/admin/dashboard/");
  return data;
}

export async function fetchProperties() {
  const { data } = await api.get("/rbnb/properties/");
  return unwrapList(data);
}

export async function fetchReservations() {
  const { data } = await api.get("/rbnb/reservations/");
  return unwrapList(data);
}

export async function fetchReviews() {
  const { data } = await api.get("/rbnb/reviews/");
  return unwrapList(data);
}
