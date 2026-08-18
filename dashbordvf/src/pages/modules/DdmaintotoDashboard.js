import React, { useMemo } from "react";
import dayjs from "dayjs";
import { ClipboardList, Fuel, TriangleAlert, Truck, Wallet } from "lucide-react";
import StatCard from "../../components/StatCard";
import ChartCard from "../../components/ChartCard";
import Loader from "../../components/Loader";
import ErrorState from "../../components/ErrorState";
import DataTable from "../../components/DataTable";
import SimpleBarChart from "../../components/charts/SimpleBarChart";
import BreakdownBarChart from "../../components/charts/BreakdownBarChart";
import { useModuleData } from "../../hooks/useModuleData";
import {
  fetchAlertes,
  fetchControlesSecurite,
  fetchCouts,
  fetchOrdresTravail,
  fetchRechargesCarburant,
  fetchVehicules,
} from "../../api/ddmaintoto";
import { formatCurrency, formatNumber } from "../../utils/format";
import { groupByMonth, daysSince } from "../../utils/aggregate";
import { CATEGORICAL, STATUS } from "../../theme/colors";

const ACCENT = "#eb6834"; // slot 2 orange — identite DD Maintoto dans ce dashboard
const STALE_DAYS = 30;

const OT_STATUS = {
  OUVERT: ["Ouvert", STATUS.warning],
  EN_COURS: ["En cours", "#2a78d6"],
  TERMINE: ["Termine", STATUS.good],
  ANNULE: ["Annule", "#898781"],
};

const COUT_CATEGORY = {
  MAINTENANCE: ["Maintenance", CATEGORICAL.light[0]],
  CARBURANT: ["Carburant", CATEGORICAL.light[1]],
  PEAGE: ["Peages", CATEGORICAL.light[2]],
  ASSURANCE: ["Assurance", CATEGORICAL.light[3]],
  TAXE: ["Taxes", CATEGORICAL.light[4]],
  AUTRE: ["Autre", CATEGORICAL.light[5]],
};

function vehiculeStatusColor(statut) {
  const s = (statut || "").toUpperCase();
  if (s.includes("SERVICE") && !s.includes("HORS")) return STATUS.good;
  if (s.includes("PANNE") || s.includes("HORS")) return STATUS.critical;
  if (s.includes("MAINTENANCE") || s.includes("ATELIER")) return STATUS.warning;
  return "#898781";
}

async function loadDdmaintoto() {
  const [vehicules, ordres, alertes, couts, recharges, controles] = await Promise.all([
    fetchVehicules(),
    fetchOrdresTravail(),
    fetchAlertes(),
    fetchCouts(),
    fetchRechargesCarburant(),
    fetchControlesSecurite(),
  ]);
  return { vehicules, ordres, alertes, couts, recharges, controles };
}

export default function DdmaintotoDashboard() {
  const { data, loading, error, reload } = useModuleData(loadDdmaintoto, []);

  const derived = useMemo(() => {
    if (!data) return null;
    const { vehicules, ordres, alertes, couts, recharges, controles } = data;

    const statutCounts = new Map();
    for (const v of vehicules) {
      const key = v.statut || "INCONNU";
      statutCounts.set(key, (statutCounts.get(key) || 0) + 1);
    }
    const vehiculeBreakdown = Array.from(statutCounts.entries()).map(([label, value]) => ({
      label,
      value,
      color: vehiculeStatusColor(label),
    }));

    const otCounts = new Map();
    for (const o of ordres) {
      otCounts.set(o.statut, (otCounts.get(o.statut) || 0) + 1);
    }
    const otBreakdown = Array.from(otCounts.entries()).map(([status, value]) => {
      const [label, color] = OT_STATUS[status] || [status, "#898781"];
      return { label, value, color };
    });

    const activeAlertes = alertes.filter((a) => a.est_active);
    const alerteCounts = new Map();
    for (const a of activeAlertes) {
      alerteCounts.set(a.niveau, (alerteCounts.get(a.niveau) || 0) + 1);
    }
    const alerteBreakdown = [
      { label: "Critique", value: alerteCounts.get("CRITIQUE") || 0, color: STATUS.critical },
      { label: "Avertissement", value: alerteCounts.get("AVERTISSEMENT") || 0, color: STATUS.warning },
    ];

    const coutsByMonth = groupByMonth(couts, "date", "montant").map((b) => ({
      label: b.label,
      value: Math.round(b.total),
    }));

    const coutCatTotals = new Map();
    for (const c of couts) {
      coutCatTotals.set(c.categorie, (coutCatTotals.get(c.categorie) || 0) + Number(c.montant || 0));
    }
    const coutBreakdown = Array.from(coutCatTotals.entries()).map(([cat, value]) => {
      const [label, color] = COUT_CATEGORY[cat] || [cat, "#898781"];
      return { label, value: Math.round(value), color };
    });

    // Derniere activite connue par vehicule : max(date) parmi ordres de
    // travail, recharges carburant et controles de securite (ReleveKilometrique
    // n'est pas expose par l'API). Un vehicule sans trace recente dans ces 3
    // sources est considere "sans mouvement".
    const lastActivity = new Map();
    const bump = (vehiculeId, rawDate) => {
      if (!vehiculeId || !rawDate) return;
      const d = dayjs(rawDate);
      if (!d.isValid()) return;
      const prev = lastActivity.get(vehiculeId);
      if (!prev || d.isAfter(prev)) lastActivity.set(vehiculeId, d);
    };
    ordres.forEach((o) => bump(o.vehicule, o.date_ouverture));
    recharges.forEach((r) => bump(r.vehicule, r.date));
    controles.forEach((c) => bump(c.vehicule, c.date));

    const totalCout = couts.reduce((s, c) => s + Number(c.montant || 0), 0);

    const inactiveVehicules = vehicules
      .map((v) => {
        const last = lastActivity.get(v.id);
        return {
          id: v.id,
          immatriculation: v.immatriculation,
          modele: `${v.marque || ""} ${v.modele || ""}`.trim(),
          statut: v.statut,
          lastActivity: last ? last.format("DD/MM/YYYY") : "Jamais",
          days: last ? daysSince(last) : null,
        };
      })
      .filter((v) => v.days === null || v.days >= STALE_DAYS)
      .sort((a, b) => (b.days ?? 99999) - (a.days ?? 99999))
      .slice(0, 10);

    return {
      vehiculeBreakdown,
      otBreakdown,
      alerteBreakdown,
      coutsByMonth,
      coutBreakdown,
      totalCout,
      inactiveVehicules,
      otOuvertsEnCours: ordres.filter((o) => o.statut === "OUVERT" || o.statut === "EN_COURS").length,
    };
  }, [data]);

  if (loading) return <Loader label="Chargement du module DD Maintoto..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { vehicules, ordres, alertes } = data;
  const { vehiculeBreakdown, otBreakdown, alerteBreakdown, coutsByMonth, coutBreakdown, totalCout, inactiveVehicules, otOuvertsEnCours } =
    derived;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold">DD Maintoto — Flotte & maintenance</h1>
        <p className="text-sm text-ink-secondary dark:text-ink-secondary-dark mt-1">
          Etat de la flotte, ordres de travail, couts et alertes.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Vehicules" value={formatNumber(vehicules.length)} icon={Truck} accent={ACCENT} />
        <StatCard
          label="Ordres de travail actifs"
          value={formatNumber(otOuvertsEnCours)}
          icon={ClipboardList}
          accent={ACCENT}
          hint={`${formatNumber(ordres.length)} au total`}
        />
        <StatCard
          label="Alertes actives"
          value={formatNumber(alertes.filter((a) => a.est_active).length)}
          icon={TriangleAlert}
          accent={ACCENT}
        />
        <StatCard label="Cout total" value={formatCurrency(totalCout)} icon={Wallet} accent={ACCENT} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Vehicules par statut">
          <BreakdownBarChart data={vehiculeBreakdown} valueFormatter={formatNumber} />
        </ChartCard>

        <ChartCard title="Ordres de travail par statut">
          <BreakdownBarChart data={otBreakdown} valueFormatter={formatNumber} />
        </ChartCard>

        <ChartCard title="Couts par mois" subtitle="Total des couts (maintenance, carburant, peages...) 12 derniers mois">
          <SimpleBarChart data={coutsByMonth} color={ACCENT} valueFormatter={(v) => formatCurrency(v)} />
        </ChartCard>

        <ChartCard title="Couts par categorie">
          <BreakdownBarChart data={coutBreakdown} valueFormatter={(v) => formatCurrency(v)} />
        </ChartCard>

        <ChartCard title="Alertes actives par niveau">
          <BreakdownBarChart data={alerteBreakdown} height={140} valueFormatter={formatNumber} />
        </ChartCard>

        <ChartCard title="Recharges carburant" subtitle="Vue rapide de l'activite carburant de la flotte">
          <div className="flex items-center gap-3 py-6 justify-center text-ink-secondary dark:text-ink-secondary-dark">
            <Fuel size={22} />
            <span className="text-sm">
              {formatNumber(data.recharges.length)} recharges enregistrees au total
            </span>
          </div>
        </ChartCard>
      </div>

      <ChartCard
        title="Vehicules sans activite recente"
        subtitle={`Aucun ordre de travail, recharge carburant ou controle de securite depuis au moins ${STALE_DAYS} jours`}
      >
        <DataTable
          columns={[
            { key: "immatriculation", label: "Immatriculation" },
            { key: "modele", label: "Vehicule" },
            { key: "statut", label: "Statut" },
            { key: "lastActivity", label: "Derniere activite" },
            { key: "days", label: "Jours ecoules", align: "right", render: (r) => (r.days === null ? "—" : formatNumber(r.days)) },
          ]}
          rows={inactiveVehicules}
          emptyLabel="Tous les vehicules ont eu une activite recente."
        />
      </ChartCard>
    </div>
  );
}
