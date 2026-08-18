import { useCallback, useEffect, useState } from "react";

// Charge un ensemble de requetes nommees en parallele et expose
// { data, loading, error, reload }. `fetcher` doit retourner un objet
// { cle: valeur, ... } (typiquement via Promise.all sur des appels api.get).
export function useModuleData(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fetcher();
      setState({ data, loading: false, error: null });
    } catch (err) {
      const message =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        err?.message ||
        "Une erreur est survenue lors du chargement des donnees.";
      setState({ data: null, loading: false, error: message });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
