import React from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Home, Boxes, Wrench, ArrowRight, CalendarClock, Wallet, TriangleAlert } from "lucide-react";
import StatCard from "../components/StatCard";
import ChartCard from "../components/ChartCard";
import Loader from "../components/Loader";
import ErrorState from "../components/ErrorState";
import { useModuleData } from "../hooks/useModuleData";
import { useTheme } from "../context/ThemeContext";
import { fetchAdminDashboard, fetchReservations } from "../api/rbnb";
import { fetchProduits, fetchMouvements } from "../api/ddstock";
import { fetchVehicules, fetchOrdresTravail, fetchAlertes } from "../api/ddmaintoto";
import { formatCurrency, formatNumber } from "../utils/format";
import { groupByMonth } from "../utils/aggregate";
import { CHROME } from "../theme/colors";

const ACCENT = { rbnb: "#1baf7a", ddstock: "#2a78d6", ddmaintoto: "#eb6834" };

async function loadOverview() {
  const [rbnbDash, reservations, produits, mouvements, vehicules, ordres, alertes] = await Promise.all([
    fetchAdminDashboard().catch(() => null),
    fetchReservations().catch(() => []),
    fetchProduits().catch(() => []),
    fetchMouvements().catch(() => []),
    fetchVehicules().catch(() => []),
    fetchOrdresTravail().catch(() => []),
    fetchAlertes().catch(() => []),
  ]);
  return { rbnbDash, reservations, produits, mouvements, vehicules, ordres, alertes };
}

export default function Overview() {
  const { data, loading, error, reload } = useModuleData(loadOverview, []);
  const { isDark } = useTheme();
  const chrome = isDark ? CHROME.dark : CHROME.light;

  if (loading) return <Loader label="Chargement de la vue d'ensemble..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { rbnbDash, reservations, produits, mouvements, vehicules, ordres, alertes } = data;

  const produitsSousSeuil = produits.filter(
    (p) => Number(p.current_stock ?? 0) <= Number(p.min_stock ?? 0)
  ).length;
  const alertesActives = alertes.filter((a) => a.est_active).length;

  const resByMonth = groupByMonth(reservations, "created_at");
  const movByMonth = groupByMonth(mouvements, "cree_le");
  const otByMonth = groupByMonth(ordres, "date_ouverture");
  const activity = resByMonth.map((b, i) => ({
    label: b.label,
    Reservations: b.count,
    "Mouvements stock": movByMonth[i]?.count ?? 0,
    "Ordres de travail": otByMonth[i]?.count ?? 0,
  }));

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold">Vue d'ensemble</h1>
        <p className="text-sm text-ink-secondary dark:text-ink-secondary-dark mt-1">
          Indicateurs cles des modules RBNB, DD Stock et DD Maintoto.
        </p>
      </div>

      <ModuleSection
        title="RBNB — Locations"
        to="/rbnb"
        icon={Home}
        accent={ACCENT.rbnb}
        stats={[
          { label: "Reservations", value: formatNumber(rbnbDash?.reservations?.total ?? reservations.length), icon: CalendarClock },
          { label: "Logements actifs", value: formatNumber(rbnbDash?.properties?.active ?? 0), icon: Home },
          { label: "Revenu total", value: formatCurrency(rbnbDash?.financials?.total_revenue ?? 0), icon: Wallet },
        ]}
      />

      <ModuleSection
        title="DD Stock — Entrepots & production"
        to="/ddstock"
        icon={Boxes}
        accent={ACCENT.ddstock}
        stats={[
          { label: "Produits references", value: formatNumber(produits.length), icon: Boxes },
          { label: "Mouvements enregistres", value: formatNumber(mouvements.length), icon: CalendarClock },
          { label: "Produits sous seuil min.", value: formatNumber(produitsSousSeuil), icon: TriangleAlert },
        ]}
      />

      <ModuleSection
        title="DD Maintoto — Flotte & maintenance"
        to="/ddmaintoto"
        icon={Wrench}
        accent={ACCENT.ddmaintoto}
        stats={[
          { label: "Vehicules", value: formatNumber(vehicules.length), icon: Wrench },
          { label: "Ordres de travail", value: formatNumber(ordres.length), icon: CalendarClock },
          { label: "Alertes actives", value: formatNumber(alertesActives), icon: TriangleAlert },
        ]}
      />

      <ChartCard
        title="Activite mensuelle, tous modules"
        subtitle="Nombre d'evenements par mois sur les 12 derniers mois (reservations, mouvements de stock, ordres de travail)"
      >
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <LineChart data={activity} margin={{ left: -12, right: 12, top: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={chrome.gridline} />
              <XAxis
                dataKey="label"
                tick={{ fill: chrome.muted, fontSize: 12 }}
                axisLine={{ stroke: chrome.baseline }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: chrome.muted, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: chrome.surface,
                  border: `1px solid ${chrome.gridline}`,
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelStyle={{ color: chrome.textPrimary }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="Reservations" stroke={ACCENT.rbnb} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Mouvements stock" stroke={ACCENT.ddstock} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Ordres de travail" stroke={ACCENT.ddmaintoto} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}

function ModuleSection({ title, to, icon: Icon, accent, stats }) {
  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon size={18} color={accent} />
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>
        <Link
          to={to}
          className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary dark:text-ink-secondary-dark hover:text-ink-primary dark:hover:text-ink-primary-dark"
        >
          Voir le detail <ArrowRight size={14} />
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} accent={accent} />
        ))}
      </div>
    </section>
  );
}
