import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useBiAuth } from "../context/BiAuthContext";
import Layout from "./Layout";

// `source` selectionne quelle session est requise pour cette page :
// "dinngdonng" (API dinngdonng, defaut) ou "bi" (API Analytiques BI-LOCAL).
// Les deux sessions sont independantes - un utilisateur peut n'avoir que l'une des deux.
export default function ProtectedRoute({ children, source = "dinngdonng" }) {
  const dinngdonng = useAuth();
  const bi = useBiAuth();
  const location = useLocation();

  const session = source === "bi" ? bi : dinngdonng;

  if (!session.isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location, need: source }} />;
  }
  return <Layout>{children}</Layout>;
}
