import React, { useMemo } from "react";
import { CalendarClock, Home, Percent, Star, Users, Wallet } from "lucide-react";
import StatCard from "../../components/StatCard";
import ChartCard from "../../components/ChartCard";
import Loader from "../../components/Loader";
import ErrorState from "../../components/ErrorState";
import DataTable from "../../components/DataTable";
import SimpleBarChart from "../../components/charts/SimpleBarChart";
import BreakdownBarChart from "../../components/charts/BreakdownBarChart";
import { useModuleData } from "../../hooks/useModuleData";
import { fetchAdminDashboard, fetchProperties, fetchReservations } from "../../api/rbnb";
import { formatCurrency, formatNumber, formatPercent } from "../../utils/format";
import { groupByMonth, groupByWeekday } from "../../utils/aggregate";
import { STATUS } from "../../theme/colors";

const ACCENT = "#1baf7a"; // slot 3 aqua — identite du module RBNB dans ce dashboard

const STATUS_LABELS = {
  pending: ["En attente", STATUS.warning],
  confirmed: ["Confirmee", "#2a78d6"],
  extended: ["Prolongee", "#2a78d6"],
  completed: ["Terminee", STATUS.good],
  cancelled_by_guest: ["Annulee (client)", STATUS.critical],
  cancelled_by_host: ["Annulee (hote)", STATUS.critical],
};

async function loadRbnb() {
  const [dashboard, properties, reservations] = await Promise.all([
    fetchAdminDashboard(),
    fetchProperties(),
    fetchReservations(),
  ]);
  return { dashboard, properties, reservations };
}

export default function RbnbDashboard() {
  const { data, loading, error, reload } = useModuleData(loadRbnb, []);

  const derived = useMemo(() => {
    if (!data) return null;
    const { properties, reservations } = data;

    const byMonth = groupByMonth(reservations, "created_at").map((b) => ({ label: b.label, value: b.count }));
    const revenueByMonth = groupByMonth(reservations, "created_at", "total_price").map((b) => ({
      label: b.label,
      value: Math.round(b.total),
    }));
    const byWeekday = groupByWeekday(reservations, "check_in_date").map((d) => ({
      label: d.label,
      value: d.count,
    }));
    const propertiesByMonth = groupByMonth(properties, "created_at").map((b) => ({
      label: b.label,
      value: b.count,
    }));

    const statusCounts = new Map();
    for (const r of reservations) {
      statusCounts.set(r.status, (statusCounts.get(r.status) || 0) + 1);
    }
    const statusBreakdown = Array.from(statusCounts.entries()).map(([status, value]) => {
      const [label, color] = STATUS_LABELS[status] || [status, "#898781"];
      return { label, value, color };
    });

    const ownerCounts = new Map();
    for (const p of properties) {
      const key = p.owner?.id ?? p.owner;
      if (key === undefined || key === null) continue;
      const name = p.owner?.full_name || p.owner?.email || `Utilisateur #${key}`;
      const entry = ownerCounts.get(key) || { id: key, name, count: 0 };
      entry.count += 1;
      ownerCounts.set(key, entry);
    }
    const topOwners = Array.from(ownerCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const busiestMonth = byMonth.reduce((best, b) => (b.value > (best?.value ?? -1) ? b : best), null);
    const busiestWeekday = byWeekday.reduce((best, b) => (b.value > (best?.value ?? -1) ? b : best), null);

    return {
      byMonth,
      revenueByMonth,
      byWeekday,
      propertiesByMonth,
      statusBreakdown,
      topOwners,
      busiestMonth,
      busiestWeekday,
    };
  }, [data]);

  if (loading) return <Loader label="Chargement du module RBNB..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { dashboard, reservations } = data;
  const {
    byMonth,
    revenueByMonth,
    byWeekday,
    propertiesByMonth,
    statusBreakdown,
    topOwners,
    busiestMonth,
    busiestWeekday,
  } = derived;

  const highlightMonthIdx = byMonth.findIndex((b) => b.label === busiestMonth?.label);
  const highlightDayIdx = byWeekday.findIndex((b) => b.label === busiestWeekday?.label);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold">RBNB — Locations de logements</h1>
        <p className="text-sm text-ink-secondary dark:text-ink-secondary-dark mt-1">
          Reservations, revenus et performance des logements.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Reservations totales"
          value={formatNumber(dashboard?.reservations?.total ?? reservations.length)}
          icon={CalendarClock}
          accent={ACCENT}
          hint={`${formatNumber(dashboard?.reservations?.ongoing ?? 0)} en cours`}
        />
        <StatCard
          label="Revenu total"
          value={formatCurrency(dashboard?.financials?.total_revenue ?? 0)}
          icon={Wallet}
          accent={ACCENT}
        />
        <StatCard
          label="Logements actifs"
          value={`${formatNumber(dashboard?.properties?.active ?? 0)} / ${formatNumber(dashboard?.properties?.total ?? 0)}`}
          icon={Home}
          accent={ACCENT}
          hint={`${formatNumber(dashboard?.properties?.pending_validation ?? 0)} en attente de validation`}
        />
        <StatCard
          label="Taux d'occupation (mois)"
          value={formatPercent(dashboard?.financials?.occupancy_rate_this_month ?? 0)}
          icon={Percent}
          accent={ACCENT}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard
          title="Reservations par mois"
          subtitle={busiestMonth ? `Pic d'activite : ${busiestMonth.label} (${formatNumber(busiestMonth.value)} reservations)` : undefined}
        >
          <SimpleBarChart data={byMonth} color={ACCENT} highlightIndex={highlightMonthIdx} valueFormatter={formatNumber} />
        </ChartCard>

        <ChartCard
          title="Revenu par mois"
          subtitle="Somme du montant des reservations creees dans le mois"
        >
          <SimpleBarChart data={revenueByMonth} color={ACCENT} valueFormatter={(v) => formatCurrency(v)} />
        </ChartCard>

        <ChartCard
          title="Reservations par jour d'arrivee"
          subtitle={busiestWeekday ? `Jour le plus demande : ${busiestWeekday.label}` : "Quel jour de la semaine est le plus demande"}
        >
          <SimpleBarChart data={byWeekday} color={ACCENT} highlightIndex={highlightDayIdx} valueFormatter={formatNumber} />
        </ChartCard>

        <ChartCard title="Repartition des reservations par statut">
          <BreakdownBarChart data={statusBreakdown} valueFormatter={formatNumber} />
        </ChartCard>

        <ChartCard title="Logements crees par mois" subtitle="Nouveaux logements publies par les hotes">
          <SimpleBarChart data={propertiesByMonth} color={ACCENT} valueFormatter={formatNumber} />
        </ChartCard>

        <ChartCard title="Hotes les plus actifs" subtitle="Nombre de logements crees par utilisateur">
          <DataTable
            columns={[
              { key: "name", label: "Hote" },
              { key: "count", label: "Logements", align: "right" },
            ]}
            rows={topOwners}
          />
        </ChartCard>
      </div>

      <ChartCard title="Top logements" subtitle="Classes par nombre de reservations et note moyenne">
        <DataTable
          columns={[
            { key: "title", label: "Logement" },
            { key: "city", label: "Ville" },
            { key: "total_reservations", label: "Reservations", align: "right" },
            {
              key: "average_rating",
              label: "Note",
              align: "right",
              render: (r) => (
                <span className="inline-flex items-center gap-1 justify-end">
                  <Star size={12} className="fill-current text-[#eda100]" />
                  {Number(r.average_rating ?? 0).toFixed(1)}
                </span>
              ),
            },
            { key: "total_days_occupied", label: "Jours occupes", align: "right" },
          ]}
          rows={dashboard?.top_properties || []}
        />
      </ChartCard>

      <p className="text-xs text-ink-muted flex items-center gap-1.5">
        <Users size={13} /> {formatNumber(dashboard?.users?.total ?? 0)} utilisateurs enregistres sur la plateforme.
      </p>
    </div>
  );
}
