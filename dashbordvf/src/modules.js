import { LayoutDashboard, Home, Boxes, Wrench, TrendingUp, Factory } from "lucide-react";
import { CATEGORICAL } from "./theme/colors";

// Registre central des modules affiches dans le dashboard. Ajouter un module
// revient a ajouter une entree ici + une page dans src/pages/modules/.
// `source` indique quelle connexion (donc quel token) est necessaire :
// "dinngdonng" -> AuthContext (API dinngdonng) / "bi" -> BiAuthContext (API Analytiques BI-LOCAL).
export const MODULES = [
  {
    id: "overview",
    label: "Vue d'ensemble",
    path: "/",
    icon: LayoutDashboard,
    accent: CATEGORICAL.light[0],
    source: "dinngdonng",
  },
  {
    id: "rbnb",
    label: "RBNB (Locations)",
    path: "/rbnb",
    icon: Home,
    accent: CATEGORICAL.light[2],
    source: "dinngdonng",
  },
  {
    id: "ddstock",
    label: "DD Stock",
    path: "/ddstock",
    icon: Boxes,
    accent: CATEGORICAL.light[0],
    source: "dinngdonng",
  },
  {
    id: "ddmaintoto",
    label: "DD Maintoto (Flotte)",
    path: "/ddmaintoto",
    icon: Wrench,
    accent: CATEGORICAL.light[1],
    source: "dinngdonng",
  },
  {
    id: "ventes-commandes",
    label: "Ventes & Commandes",
    path: "/analytiques/ventes-commandes",
    icon: TrendingUp,
    accent: CATEGORICAL.light[4],
    source: "bi",
  },
  {
    id: "usine",
    label: "Usine",
    path: "/analytiques/usine",
    icon: Factory,
    accent: CATEGORICAL.light[6],
    source: "bi",
  },
];

export const SOURCES = {
  dinngdonng: { label: "API DinngDonng", groupLabel: "Modules" },
  bi: { label: "Analytiques (BI-LOCAL)", groupLabel: "Analytiques" },
};
