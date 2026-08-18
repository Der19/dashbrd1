import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Boxes, PackageX, Truck, Warehouse } from "lucide-react";
import StatCard from "../../components/StatCard";
import ChartCard from "../../components/ChartCard";
import Loader from "../../components/Loader";
import ErrorState from "../../components/ErrorState";
import DataTable from "../../components/DataTable";
import BreakdownBarChart from "../../components/charts/BreakdownBarChart";
import { useModuleData } from "../../hooks/useModuleData";
import {
  fetchEntrepots,
  fetchFournisseurs,
  fetchMachineMovements,
  fetchMachines,
  fetchMouvements,
  fetchProduits,
} from "../../api/ddstock";
import { formatNumber } from "../../utils/format";
import { groupByMonth, latestActivityByKey, daysSince } from "../../utils/aggregate";
import { useTheme } from "../../context/ThemeContext";
import { CHROME, STATUS } from "../../theme/colors";

const ACCENT = "#2a78d6"; // slot 1 blue — identite DD Stock dans ce dashboard
const ORANGE = "#eb6834";
const STALE_DAYS = 30; // au-dela, un produit/machine est considere "dormant"

async function loadDdstock() {
  const [produits, mouvements, fournisseurs, entrepots, machines, machineMovements] = await Promise.all([
    fetchProduits(),
    fetchMouvements(),
    fetchFournisseurs(),
    fetchEntrepots(),
    fetchMachines(),
    fetchMachineMovements(),
  ]);
  return { produits, mouvements, fournisseurs, entrepots, machines, machineMovements };
}

export default function DdstockDashboard() {
  const { data, loading, error, reload } = useModuleData(loadDdstock, []);
  const { isDark } = useTheme();
  const chrome = isDark ? CHROME.dark : CHROME.light;

  const derived = useMemo(() => {
    if (!data) return null;
    const { produits, mouvements, machines, machineMovements } = data;

    const movByMonth = groupByMonth(mouvements, "cree_le");
    const entreesByMonth = groupByMonth(
      mouvements.filter((m) => m.type_mouvement === "ENTREE"),
      "cree_le"
    );
    const sortiesByMonth = groupByMonth(
      mouvements.filter((m) => m.type_mouvement === "SORTIE"),
      "cree_le"
    );
    const monthlyFlow = movByMonth.map((b, i) => ({
      label: b.label,
      Entrees: entreesByMonth[i]?.count ?? 0,
      Sorties: sortiesByMonth[i]?.count ?? 0,
    }));

    let rupture = 0;
    let bas = 0;
    let ok = 0;
    for (const p of produits) {
      const stock = Number(p.current_stock ?? 0);
      const min = Number(p.min_stock ?? 0);
      if (stock <= 0) rupture += 1;
      else if (stock <= min) bas += 1;
      else ok += 1;
    }
    const stockBreakdown = [
      { label: "Rupture", value: rupture, color: STATUS.critical },
      { label: "Stock bas", value: bas, color: STATUS.warning },
      { label: "Stock OK", value: ok, color: STATUS.good },
    ];

    const lastMoveByProduit = latestActivityByKey([mouvements], (m) => m.produit, "cree_le");
    const dormantProduits = produits
      .map((p) => {
        const last = lastMoveByProduit.get(p.id);
        return {
          id: p.id,
          nom: p.nom,
          sku: p.sku,
          current_stock: p.current_stock,
          lastMove: last ? last.format("DD/MM/YYYY") : "Jamais",
          days: last ? daysSince(last) : null,
        };
      })
      .filter((p) => p.days === null || p.days >= STALE_DAYS)
      .sort((a, b) => (b.days ?? 99999) - (a.days ?? 99999))
      .slice(0, 10);

    const lastMoveByMachine = latestActivityByKey([machineMovements], (m) => m.machine, "date_heure");
    const dormantMachines = machines
      .map((m) => {
        const last = lastMoveByMachine.get(m.id);
        return {
          id: m.id,
          nom: m.nom,
          code: m.code,
          lastMove: last ? last.format("DD/MM/YYYY") : "Jamais",
          days: last ? daysSince(last) : null,
        };
      })
      .filter((m) => m.days === null || m.days >= STALE_DAYS)
      .sort((a, b) => (b.days ?? 99999) - (a.days ?? 99999))
      .slice(0, 10);

    const topMachines = [...machines]
      .sort((a, b) => Number(b.temps_utilisation_total_heures ?? 0) - Number(a.temps_utilisation_total_heures ?? 0))
      .slice(0, 8)
      .map((m) => ({ label: m.nom || m.code, value: Math.round(Number(m.temps_utilisation_total_heures ?? 0)), color: ACCENT }));

    return { monthlyFlow, stockBreakdown, dormantProduits, dormantMachines, topMachines };
  }, [data]);

  if (loading) return <Loader label="Chargement du module DD Stock..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { produits, mouvements, fournisseurs, entrepots } = data;
  const { monthlyFlow, stockBreakdown, dormantProduits, dormantMachines, topMachines } = derived;
  const rupture = stockBreakdown[0].value;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold">DD Stock — Entrepots & production</h1>
        <p className="text-sm text-ink-secondary dark:text-ink-secondary-dark mt-1">
          Niveaux de stock, mouvements et activite des machines.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Produits references" value={formatNumber(produits.length)} icon={Boxes} accent={ACCENT} />
        <StatCard
          label="Ruptures / stock bas"
          value={formatNumber(rupture + stockBreakdown[1].value)}
          icon={PackageX}
          accent={ACCENT}
          hint={`dont ${formatNumber(rupture)} en rupture totale`}
        />
        <StatCard label="Mouvements enregistres" value={formatNumber(mouvements.length)} icon={Truck} accent={ACCENT} />
        <StatCard
          label="Fournisseurs / entrepots"
          value={`${formatNumber(fournisseurs.length)} / ${formatNumber(entrepots.length)}`}
          icon={Warehouse}
          accent={ACCENT}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Mouvements de stock par mois" subtitle="Entrees vs sorties, 12 derniers mois">
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={monthlyFlow} margin={{ left: -12, right: 12, top: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={chrome.gridline} />
                <XAxis dataKey="label" tick={{ fill: chrome.muted, fontSize: 12 }} axisLine={{ stroke: chrome.baseline }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: chrome.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: chrome.gridline, opacity: 0.5 }}
                  contentStyle={{ backgroundColor: chrome.surface, border: `1px solid ${chrome.gridline}`, borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: chrome.textPrimary }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Entrees" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Bar dataKey="Sorties" fill={ORANGE} radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Etat des stocks" subtitle="Produits classes selon leur seuil minimum">
          <BreakdownBarChart data={stockBreakdown} valueFormatter={formatNumber} />
        </ChartCard>

        <ChartCard title="Machines les plus utilisees" subtitle="Temps d'utilisation cumule (heures)">
          <BreakdownBarChart data={topMachines} valueFormatter={(v) => `${formatNumber(v)} h`} />
        </ChartCard>

        <ChartCard title="Machines sans mouvement recent" subtitle={`Aucune activite depuis au moins ${STALE_DAYS} jours`}>
          <DataTable
            columns={[
              { key: "nom", label: "Machine" },
              { key: "code", label: "Code" },
              { key: "lastMove", label: "Dernier mouvement" },
              { key: "days", label: "Jours ecoules", align: "right", render: (r) => (r.days === null ? "—" : formatNumber(r.days)) },
            ]}
            rows={dormantMachines}
            emptyLabel="Toutes les machines ont bouge recemment."
          />
        </ChartCard>
      </div>

      <ChartCard
        title="Produits sans mouvement recent"
        subtitle={`Produits dont le stock n'a pas bouge depuis au moins ${STALE_DAYS} jours (stock dormant)`}
      >
        <DataTable
          columns={[
            { key: "sku", label: "SKU" },
            { key: "nom", label: "Produit" },
            { key: "current_stock", label: "Stock actuel", align: "right" },
            { key: "lastMove", label: "Dernier mouvement" },
            { key: "days", label: "Jours ecoules", align: "right", render: (r) => (r.days === null ? "—" : formatNumber(r.days)) },
          ]}
          rows={dormantProduits}
          emptyLabel="Tous les produits ont eu un mouvement recent."
        />
      </ChartCard>
    </div>
  );
}
