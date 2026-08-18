import React, { useMemo, useState } from "react";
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
import { Boxes, Factory, Fuel, Truck, Zap } from "lucide-react";
import StatCard from "../../components/StatCard";
import ChartCard from "../../components/ChartCard";
import Loader from "../../components/Loader";
import ErrorState from "../../components/ErrorState";
import DataTable from "../../components/DataTable";
import Tabs from "../../components/Tabs";
import BreakdownBarChart from "../../components/charts/BreakdownBarChart";
import SimpleBarChart from "../../components/charts/SimpleBarChart";
import { useModuleData } from "../../hooks/useModuleData";
import {
  fetchUsineChargement,
  fetchUsineFournitures,
  fetchUsineMouvements,
  fetchUsineProduction,
  fetchUsineRetour,
  fetchUsineVehicules,
} from "../../api/bi";
import { formatNumber } from "../../utils/format";
import { groupByMonth } from "../../utils/aggregate";
import { useTheme } from "../../context/ThemeContext";
import { CATEGORICAL, CHROME } from "../../theme/colors";

const ACCENT = "#4a3aa7"; // slot 7 violet — identite Usine
const ORANGE = "#eb6834";

function topN(map, n = 10) {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);
}

function sumBy(rows, field) {
  return rows.reduce((s, r) => s + Number(r[field] || 0), 0);
}

async function loadUsine() {
  const [chargement, retour, production, mouvements, fournitures, vehicules] = await Promise.all([
    fetchUsineChargement(),
    fetchUsineRetour(),
    fetchUsineProduction(),
    fetchUsineMouvements(),
    fetchUsineFournitures(),
    fetchUsineVehicules(),
  ]);
  return { chargement, retour, production, mouvements, fournitures, vehicules };
}

function MonthlyTwoSeriesChart({ data, aKey, bKey, colorA = ACCENT, colorB = ORANGE }) {
  const { isDark } = useTheme();
  const chrome = isDark ? CHROME.dark : CHROME.light;
  return (
    <div style={{ width: "100%", height: 260 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ left: -12, right: 12, top: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={chrome.gridline} />
          <XAxis dataKey="label" tick={{ fill: chrome.muted, fontSize: 12 }} axisLine={{ stroke: chrome.baseline }} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fill: chrome.muted, fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: chrome.gridline, opacity: 0.5 }}
            contentStyle={{ backgroundColor: chrome.surface, border: `1px solid ${chrome.gridline}`, borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: chrome.textPrimary }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey={aKey} fill={colorA} radius={[4, 4, 0, 0]} maxBarSize={18} />
          <Bar dataKey={bKey} fill={colorB} radius={[4, 4, 0, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function UsineDashboard() {
  const { data, loading, error, reload } = useModuleData(loadUsine, []);
  const [tab, setTab] = useState("chargement");

  const derived = useMemo(() => {
    if (!data) return null;
    const { chargement, retour, production, mouvements, fournitures, vehicules } = data;

    // ── Chargement & Retour ────────────────────────────────
    const totalCharge = sumBy(chargement, "qte_chargement");
    const totalRetour = sumBy(retour, "qte_retour");
    const chargeByMonth = groupByMonth(chargement, "date", "qte_chargement");
    const retourByMonth = groupByMonth(retour, "date", "qte_retour");
    const chargeRetourMonthly = chargeByMonth.map((b, i) => ({
      label: b.label,
      Chargement: Math.round(b.total),
      Retour: Math.round(retourByMonth[i]?.total ?? 0),
    }));
    const chargeProduitMap = new Map();
    for (const r of chargement) {
      const key = r.produit || "Non renseigne";
      chargeProduitMap.set(key, (chargeProduitMap.get(key) || 0) + Number(r.qte_chargement || 0));
    }
    const topChargeProduits = topN(chargeProduitMap, 10).map(([produit, qte]) => ({ produit, qte: Math.round(qte) }));

    // ── Suivi Production ────────────────────────────────────
    const productionTotale = sumBy(production, "quantite");
    const productionByMonth = groupByMonth(production, "date", "quantite").map((b) => ({
      label: b.label,
      value: Math.round(b.total),
    }));
    const prodProduitMap = new Map();
    for (const r of production) {
      const key = r.produit || "Autre";
      prodProduitMap.set(key, (prodProduitMap.get(key) || 0) + Number(r.quantite || 0));
    }
    const prodBreakdown = topN(prodProduitMap, 8).map(([label, value], i) => ({
      label,
      value: Math.round(value),
      color: CATEGORICAL.light[i % CATEGORICAL.light.length],
    }));

    // ── Stock & Mouvements (produits, hors fournitures) ─────
    const mouvProduits = mouvements.filter((m) => m.fourniture_id === null || m.fourniture_id === undefined);
    const entreesQte = sumBy(mouvProduits.filter((m) => m.direction === "Entrée"), "quantite");
    const sortiesQte = sumBy(mouvProduits.filter((m) => m.direction === "Sortie"), "quantite");
    const entreesByMonth = groupByMonth(mouvProduits.filter((m) => m.direction === "Entrée"), "date", "quantite");
    const sortiesByMonth = groupByMonth(mouvProduits.filter((m) => m.direction === "Sortie"), "date", "quantite");
    const mouvMonthly = entreesByMonth.map((b, i) => ({
      label: b.label,
      Entrees: Math.round(b.total),
      Sorties: Math.round(sortiesByMonth[i]?.total ?? 0),
    }));

    // ── Fournitures ──────────────────────────────────────────
    const stockFournitures = [...fournitures]
      .map((f) => ({ libelle: f.libelle, quantite: Number(f.quantite || 0) }))
      .sort((a, b) => b.quantite - a.quantite);
    const consoFournitureMap = new Map();
    for (const m of mouvements) {
      if (!m.fourniture_id || m.direction !== "Sortie") continue;
      const key = m.fourniture || "Non renseigne";
      consoFournitureMap.set(key, (consoFournitureMap.get(key) || 0) + Number(m.quantite || 0));
    }
    const topConsoFournitures = topN(consoFournitureMap, 10).map(([label, value], i) => ({
      label,
      value: Math.round(value),
      color: CATEGORICAL.light[i % CATEGORICAL.light.length],
    }));

    // ── Vehicules (derniere lecture par vehicule) ────────────
    const byVehicule = new Map();
    for (const v of vehicules) {
      if (!v.immatriculation) continue;
      const prev = byVehicule.get(v.immatriculation);
      if (!prev || new Date(v.date) > new Date(prev.date)) byVehicule.set(v.immatriculation, v);
    }
    const vehiculeRows = Array.from(byVehicule.values()).sort(
      (a, b) => Number(b.kilometrage || 0) - Number(a.kilometrage || 0)
    );
    const kmChart = vehiculeRows.slice(0, 10).map((v) => ({
      label: v.immatriculation,
      value: Math.round(Number(v.kilometrage || 0)),
      color: ACCENT,
    }));

    // ── Energie & Eau (mouvements dont le produit evoque energie/eau) ─
    const energieEau = mouvements.filter((m) => /nerg|eau/i.test(m.produit || ""));
    const eeEntrees = groupByMonth(energieEau.filter((m) => m.direction === "Entrée"), "date", "quantite");
    const eeSorties = groupByMonth(energieEau.filter((m) => m.direction === "Sortie"), "date", "quantite");
    const eeMonthly = eeEntrees.map((b, i) => ({
      label: b.label,
      Entrees: Math.round(b.total),
      Sorties: Math.round(eeSorties[i]?.total ?? 0),
    }));

    // ── Carburant ─────────────────────────────────────────────
    const pleins = vehicules.filter((v) => Number(v.plein) === 1);
    const nbRemplissages = pleins.length;
    const volRemplissage = sumBy(pleins, "carburant");
    const volConsomme = sumBy(vehicules, "consommation");
    const carburantByMonth = groupByMonth(pleins, "date", "carburant").map((b) => ({
      label: b.label,
      value: Math.round(b.total),
    }));
    const consoParVehiculeMap = new Map();
    for (const v of vehicules) {
      if (!v.immatriculation) continue;
      consoParVehiculeMap.set(v.immatriculation, (consoParVehiculeMap.get(v.immatriculation) || 0) + Number(v.consommation || 0));
    }
    const topConsoVehicules = topN(consoParVehiculeMap, 10).map(([label, value]) => ({
      label,
      value: Math.round(value),
      color: ORANGE,
    }));

    return {
      totalCharge,
      totalRetour,
      chargeRetourMonthly,
      topChargeProduits,
      productionTotale,
      productionByMonth,
      prodBreakdown,
      entreesQte,
      sortiesQte,
      mouvMonthly,
      stockFournitures,
      topConsoFournitures,
      vehiculeRows,
      kmChart,
      eeMonthly,
      energieEauCount: energieEau.length,
      nbRemplissages,
      volRemplissage,
      volConsomme,
      carburantByMonth,
      topConsoVehicules,
    };
  }, [data]);

  if (loading) return <Loader label="Chargement Usine..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { fournitures } = data;
  const d = derived;

  const TABS = [
    { key: "chargement", label: "Chargement & Retour" },
    { key: "production", label: "Suivi Production" },
    { key: "stock", label: "Stock & Mouvements" },
    { key: "fournitures", label: "Fournitures" },
    { key: "vehicules", label: "Vehicules" },
    { key: "energie", label: "Energie & Eau" },
    { key: "carburant", label: "Carburant" },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold">Usine</h1>
        <p className="text-sm text-ink-secondary dark:text-ink-secondary-dark mt-1">
          Chargement, production, stock et flotte technique (base MADJINDO3).
        </p>
      </div>

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {tab === "chargement" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard label="Total charge" value={formatNumber(d.totalCharge)} icon={Truck} accent={ACCENT} />
            <StatCard label="Total retourne" value={formatNumber(d.totalRetour)} icon={Truck} accent={ACCENT} />
            <StatCard
              label="Taux de retour"
              value={d.totalCharge ? `${((d.totalRetour / d.totalCharge) * 100).toFixed(1)}%` : "—"}
              icon={Boxes}
              accent={ACCENT}
            />
          </div>
          <ChartCard title="Chargement vs retour par mois">
            <MonthlyTwoSeriesChart data={d.chargeRetourMonthly} aKey="Chargement" bKey="Retour" />
          </ChartCard>
          <ChartCard title="Top produits charges">
            <DataTable columns={[{ key: "produit", label: "Produit" }, { key: "qte", label: "Quantite", align: "right" }]} rows={d.topChargeProduits} />
          </ChartCard>
        </div>
      )}

      {tab === "production" && (
        <div className="space-y-4">
          <StatCard label="Production totale" value={formatNumber(d.productionTotale)} icon={Factory} accent={ACCENT} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Production par mois">
              <SimpleBarChart data={d.productionByMonth} color={ACCENT} valueFormatter={formatNumber} />
            </ChartCard>
            <ChartCard title="Repartition par produit">
              <BreakdownBarChart data={d.prodBreakdown} valueFormatter={formatNumber} />
            </ChartCard>
          </div>
        </div>
      )}

      {tab === "stock" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard label="Entrees" value={formatNumber(d.entreesQte)} icon={Boxes} accent="#2a78d6" />
            <StatCard label="Sorties" value={formatNumber(d.sortiesQte)} icon={Boxes} accent={ORANGE} />
            <StatCard label="Stock (entrees - sorties)" value={formatNumber(d.entreesQte - d.sortiesQte)} icon={Boxes} accent={ACCENT} />
          </div>
          <ChartCard title="Mouvements de produits par mois">
            <MonthlyTwoSeriesChart data={d.mouvMonthly} aKey="Entrees" bKey="Sorties" colorA="#2a78d6" colorB={ORANGE} />
          </ChartCard>
        </div>
      )}

      {tab === "fournitures" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <StatCard label="Fournitures referencees" value={formatNumber(fournitures.length)} icon={Boxes} accent={ACCENT} />
            <StatCard label="Quantite totale en stock" value={formatNumber(sumBy(fournitures, "quantite"))} icon={Boxes} accent={ACCENT} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Stock actuel" subtitle="Top 10 fournitures par quantite">
              <BreakdownBarChart
                data={d.stockFournitures.slice(0, 10).map((f) => ({ label: f.libelle, value: f.quantite, color: ACCENT }))}
                valueFormatter={formatNumber}
              />
            </ChartCard>
            <ChartCard title="Fournitures les plus consommees" subtitle="Sorties cumulees">
              <BreakdownBarChart data={d.topConsoFournitures} valueFormatter={formatNumber} />
            </ChartCard>
          </div>
          <ChartCard title="Toutes les fournitures">
            <DataTable columns={[{ key: "libelle", label: "Fourniture" }, { key: "quantite", label: "Quantite", align: "right" }]} rows={d.stockFournitures} />
          </ChartCard>
        </div>
      )}

      {tab === "vehicules" && (
        <div className="space-y-4">
          <StatCard label="Vehicules suivis" value={formatNumber(d.vehiculeRows.length)} icon={Truck} accent={ACCENT} />
          <ChartCard title="Kilometrage (derniere lecture)" subtitle="Top 10 vehicules">
            <BreakdownBarChart data={d.kmChart} valueFormatter={(v) => `${formatNumber(v)} km`} />
          </ChartCard>
          <ChartCard title="Flotte technique">
            <DataTable
              columns={[
                { key: "immatriculation", label: "Immatriculation" },
                { key: "marque", label: "Marque" },
                { key: "modele", label: "Modele" },
                { key: "chauffeur", label: "Chauffeur" },
                { key: "kilometrage", label: "Kilometrage", align: "right", render: (r) => formatNumber(r.kilometrage) },
              ]}
              rows={d.vehiculeRows}
            />
          </ChartCard>
        </div>
      )}

      {tab === "energie" && (
        <div className="space-y-4">
          <StatCard label="Mouvements Energie & Eau" value={formatNumber(d.energieEauCount)} icon={Zap} accent={ACCENT} />
          <ChartCard title="Entrees / sorties par mois" subtitle="Mouvements dont le produit evoque energie ou eau">
            <MonthlyTwoSeriesChart data={d.eeMonthly} aKey="Entrees" bKey="Sorties" colorA="#2a78d6" colorB={ORANGE} />
          </ChartCard>
        </div>
      )}

      {tab === "carburant" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard label="Nb remplissages" value={formatNumber(d.nbRemplissages)} icon={Fuel} accent={ACCENT} />
            <StatCard label="Volume rempli" value={`${formatNumber(d.volRemplissage)} L`} icon={Fuel} accent={ACCENT} />
            <StatCard label="Volume consomme" value={`${formatNumber(d.volConsomme)} L`} icon={Fuel} accent={ACCENT} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Carburant rempli par mois">
              <BreakdownBarChart
                data={d.carburantByMonth.map((b) => ({ label: b.label, value: b.value, color: ACCENT }))}
                valueFormatter={(v) => `${formatNumber(v)} L`}
              />
            </ChartCard>
            <ChartCard title="Consommation cumulee par vehicule" subtitle="Top 10">
              <BreakdownBarChart data={d.topConsoVehicules} valueFormatter={(v) => `${formatNumber(v)} L`} />
            </ChartCard>
          </div>
        </div>
      )}
    </div>
  );
}
