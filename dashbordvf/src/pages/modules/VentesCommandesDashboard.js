import React, { useMemo, useState } from "react";
import { CalendarClock, ShoppingCart, TrendingUp, Users } from "lucide-react";
import StatCard from "../../components/StatCard";
import ChartCard from "../../components/ChartCard";
import Loader from "../../components/Loader";
import ErrorState from "../../components/ErrorState";
import DataTable from "../../components/DataTable";
import Tabs from "../../components/Tabs";
import SimpleBarChart from "../../components/charts/SimpleBarChart";
import BreakdownBarChart from "../../components/charts/BreakdownBarChart";
import { useModuleData } from "../../hooks/useModuleData";
import {
  fetchVentesAppels,
  fetchVentesClients,
  fetchVentesCommandesAgent,
  fetchVentesDistribution,
} from "../../api/bi";
import { formatCurrency, formatNumber, formatPercent } from "../../utils/format";
import { groupByMonth } from "../../utils/aggregate";
import { CATEGORICAL, STATUS } from "../../theme/colors";

const ACCENT = "#e87ba4"; // slot 5 magenta — identite Ventes & Commandes

const SEGMENT_COLOR = {
  Chaud: STATUS.good,
  Tiede: STATUS.warning,
  "Non classe": "#898781",
};
const segColor = (label) => SEGMENT_COLOR[label] ?? STATUS.critical; // "Froid" -> critical

async function loadVentes() {
  const [distribution, clients, appels, commandesAgent] = await Promise.all([
    fetchVentesDistribution(),
    fetchVentesClients(),
    fetchVentesAppels(),
    fetchVentesCommandesAgent(),
  ]);
  return { distribution, clients, appels, commandesAgent };
}

function topN(map, n = 8) {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);
}

export default function VentesCommandesDashboard() {
  const { data, loading, error, reload } = useModuleData(loadVentes, []);
  const [tab, setTab] = useState("distribution");

  const derived = useMemo(() => {
    if (!data) return null;
    const { distribution, clients, appels, commandesAgent } = data;

    // ── Ventes & Distribution ──────────────────────────────
    const montantTotal = distribution.reduce((s, r) => s + Number(r.montant || 0), 0);
    const quantiteTotal = distribution.reduce((s, r) => s + Number(r.quantite || 0), 0);
    const boutiquesLivrees = new Set(distribution.filter((r) => r.nom_boutique).map((r) => r.nom_boutique)).size;
    const distribByMonth = groupByMonth(distribution, "date", "montant").map((b) => ({
      label: b.label,
      value: Math.round(b.total),
    }));
    const produitMap = new Map();
    for (const r of distribution) {
      const key = r.nom_produit || "Non renseigne";
      produitMap.set(key, (produitMap.get(key) || 0) + Number(r.montant || 0));
    }
    const produitBreakdown = topN(produitMap, 8).map(([label, value], i) => ({
      label,
      value: Math.round(value),
      color: CATEGORICAL.light[i % CATEGORICAL.light.length],
    }));
    const boutiqueMap = new Map();
    for (const r of distribution) {
      const key = r.nom_boutique || "Non renseigne";
      boutiqueMap.set(key, (boutiqueMap.get(key) || 0) + Number(r.montant || 0));
    }
    const topBoutiques = topN(boutiqueMap, 10).map(([nom, montant]) => ({ nom, montant: Math.round(montant) }));

    // ── Commandes (etat_livraison derive comme dans Streamlit) ──
    const withEtat = distribution.map((r) => ({
      ...r,
      etat_livraison: Number(r.quantitelivre || 0) > 0 ? "LIVREE" : "NON LIVREE",
    }));
    const nbCommandes = withEtat.length;
    const nbLivrees = withEtat.filter((r) => r.etat_livraison === "LIVREE").length;
    const commandesByMonth = groupByMonth(withEtat, "date").map((b) => ({ label: b.label, value: b.count }));
    const livraisonBreakdown = [
      { label: "Livree", value: nbLivrees, color: STATUS.good },
      { label: "Non livree", value: nbCommandes - nbLivrees, color: STATUS.critical },
    ];

    // ── Clients ─────────────────────────────────────────────
    const segMap = new Map();
    for (const c of clients) {
      const key = (c.couleur || "Non classe").replace("è", "e");
      segMap.set(key, (segMap.get(key) || 0) + 1);
    }
    const segBreakdown = Array.from(segMap.entries()).map(([label, value]) => ({
      label,
      value,
      color: segColor(label),
    }));
    const potentielTotal = clients.reduce((s, c) => s + Number(c.potentiel || 0), 0);
    const commercialClientMap = new Map();
    for (const c of clients) {
      if (!c.commercial) continue;
      commercialClientMap.set(c.commercial, (commercialClientMap.get(c.commercial) || 0) + 1);
    }
    const topCommerciaux = topN(commercialClientMap, 8).map(([nom, count]) => ({ nom, count }));
    const topClientsPotentiel = [...clients]
      .sort((a, b) => Number(b.potentiel || 0) - Number(a.potentiel || 0))
      .slice(0, 10);

    // ── Appels & Commentaires ────────────────────────────────
    const appelsByMonth = groupByMonth(appels, "date").map((b) => ({ label: b.label, value: b.count }));
    const appelSegMap = new Map();
    for (const a of appels) {
      const key = (a.couleur || "Non classe").replace("è", "e");
      appelSegMap.set(key, (appelSegMap.get(key) || 0) + 1);
    }
    const appelSegBreakdown = Array.from(appelSegMap.entries()).map(([label, value]) => ({
      label,
      value,
      color: segColor(label),
    }));
    const appelCommercialMap = new Map();
    for (const a of appels) {
      if (!a.commercial) continue;
      appelCommercialMap.set(a.commercial, (appelCommercialMap.get(a.commercial) || 0) + 1);
    }
    const topAppelCommerciaux = topN(appelCommercialMap, 8).map(([nom, count]) => ({ nom, count }));

    // ── Eval. C.A. Agent ─────────────────────────────────────
    const caParAgent = new Map();
    for (const r of distribution) {
      const key = r.agent_nom?.trim() || "Non renseigne";
      caParAgent.set(key, (caParAgent.get(key) || 0) + Number(r.montant || 0));
    }
    const cmdeParAgent = new Map();
    for (const c of commandesAgent) {
      if (!c.commercial) continue;
      cmdeParAgent.set(c.commercial, (cmdeParAgent.get(c.commercial) || 0) + 1);
    }
    const appelsParAgent = new Map();
    for (const a of appels) {
      if (!a.commercial) continue;
      appelsParAgent.set(a.commercial, (appelsParAgent.get(a.commercial) || 0) + 1);
    }
    const agentEval = Array.from(caParAgent.entries())
      .map(([nom, ca]) => ({
        nom,
        ca: Math.round(ca),
        commandes: cmdeParAgent.get(nom) || 0,
        appels: appelsParAgent.get(nom) || 0,
      }))
      .sort((a, b) => b.ca - a.ca)
      .slice(0, 15);
    const topAgentsChart = agentEval.slice(0, 8).map((a) => ({ label: a.nom, value: a.ca, color: ACCENT }));

    return {
      montantTotal,
      quantiteTotal,
      boutiquesLivrees,
      distribByMonth,
      produitBreakdown,
      topBoutiques,
      nbCommandes,
      nbLivrees,
      commandesByMonth,
      livraisonBreakdown,
      segBreakdown,
      potentielTotal,
      topCommerciaux,
      topClientsPotentiel,
      appelsByMonth,
      appelSegBreakdown,
      topAppelCommerciaux,
      agentEval,
      topAgentsChart,
    };
  }, [data]);

  if (loading) return <Loader label="Chargement Ventes & Commandes..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { clients, appels } = data;
  const d = derived;

  const TABS = [
    { key: "distribution", label: "Ventes & Distribution" },
    { key: "commandes", label: "Commandes" },
    { key: "clients", label: "Clients" },
    { key: "appels", label: "Appels & Commentaires" },
    { key: "eval", label: "Eval. C.A. Agent" },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold">Ventes & Commandes</h1>
        <p className="text-sm text-ink-secondary dark:text-ink-secondary-dark mt-1">
          Distribution, commandes, clients et performance commerciale (base MADJINDO3).
        </p>
      </div>

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {tab === "distribution" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard label="Montant total" value={formatCurrency(d.montantTotal)} icon={TrendingUp} accent={ACCENT} />
            <StatCard label="Quantite totale" value={formatNumber(d.quantiteTotal)} icon={ShoppingCart} accent={ACCENT} />
            <StatCard label="Boutiques livrees" value={formatNumber(d.boutiquesLivrees)} icon={Users} accent={ACCENT} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Montant des ventes par mois">
              <SimpleBarChart data={d.distribByMonth} color={ACCENT} valueFormatter={(v) => formatCurrency(v)} />
            </ChartCard>
            <ChartCard title="Repartition par produit" subtitle="Montant cumule, top 8">
              <BreakdownBarChart data={d.produitBreakdown} valueFormatter={(v) => formatCurrency(v)} />
            </ChartCard>
          </div>
          <ChartCard title="Top boutiques" subtitle="Classees par montant genere">
            <DataTable
              columns={[
                { key: "nom", label: "Boutique" },
                { key: "montant", label: "Montant", align: "right", render: (r) => formatCurrency(r.montant) },
              ]}
              rows={d.topBoutiques}
            />
          </ChartCard>
        </div>
      )}

      {tab === "commandes" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard label="Commandes" value={formatNumber(d.nbCommandes)} icon={ShoppingCart} accent={ACCENT} />
            <StatCard label="Livrees" value={formatNumber(d.nbLivrees)} icon={CalendarClock} accent={ACCENT} />
            <StatCard
              label="Taux de livraison"
              value={formatPercent(d.nbCommandes ? (d.nbLivrees / d.nbCommandes) * 100 : 0)}
              icon={TrendingUp}
              accent={ACCENT}
            />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Commandes par mois">
              <SimpleBarChart data={d.commandesByMonth} color={ACCENT} valueFormatter={formatNumber} />
            </ChartCard>
            <ChartCard title="Livree vs non livree">
              <BreakdownBarChart data={d.livraisonBreakdown} height={140} valueFormatter={formatNumber} />
            </ChartCard>
          </div>
        </div>
      )}

      {tab === "clients" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard label="Boutiques" value={formatNumber(clients.length)} icon={Users} accent={ACCENT} />
            <StatCard label="Potentiel cumule" value={formatCurrency(d.potentielTotal)} icon={TrendingUp} accent={ACCENT} />
            <StatCard
              label="A relancer / dormants"
              value={formatNumber((d.segBreakdown.find((s) => s.label === "Tiede")?.value || 0) + (d.segBreakdown.find((s) => s.label === "Froid")?.value || 0))}
              icon={CalendarClock}
              accent={ACCENT}
            />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Segmentation clients" subtitle="Chaud (actif) / Tiede (a relancer) / Froid (dormant)">
              <BreakdownBarChart data={d.segBreakdown} height={140} valueFormatter={formatNumber} />
            </ChartCard>
            <ChartCard title="Commerciaux les plus actifs" subtitle="Nombre de boutiques affectees">
              <DataTable columns={[{ key: "nom", label: "Commercial" }, { key: "count", label: "Boutiques", align: "right" }]} rows={d.topCommerciaux} />
            </ChartCard>
          </div>
          <ChartCard title="Top clients par potentiel">
            <DataTable
              columns={[
                { key: "nom_boutique", label: "Boutique" },
                { key: "zone", label: "Zone" },
                { key: "commercial", label: "Commercial" },
                { key: "potentiel", label: "Potentiel", align: "right", render: (r) => formatCurrency(r.potentiel) },
              ]}
              rows={d.topClientsPotentiel}
            />
          </ChartCard>
        </div>
      )}

      {tab === "appels" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <StatCard label="Appels & commentaires" value={formatNumber(appels.length)} icon={CalendarClock} accent={ACCENT} />
            <StatCard label="Commerciaux actifs" value={formatNumber(d.topAppelCommerciaux.length)} icon={Users} accent={ACCENT} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Appels par mois">
              <SimpleBarChart data={d.appelsByMonth} color={ACCENT} valueFormatter={formatNumber} />
            </ChartCard>
            <ChartCard title="Repartition par temperature client">
              <BreakdownBarChart data={d.appelSegBreakdown} height={140} valueFormatter={formatNumber} />
            </ChartCard>
          </div>
          <ChartCard title="Top commerciaux" subtitle="Nombre d'appels/commentaires enregistres">
            <DataTable columns={[{ key: "nom", label: "Commercial" }, { key: "count", label: "Appels", align: "right" }]} rows={d.topAppelCommerciaux} />
          </ChartCard>
        </div>
      )}

      {tab === "eval" && (
        <div className="space-y-4">
          <ChartCard title="Top agents par chiffre d'affaires">
            <BreakdownBarChart data={d.topAgentsChart} valueFormatter={(v) => formatCurrency(v)} />
          </ChartCard>
          <ChartCard title="Performance detaillee par agent">
            <DataTable
              columns={[
                { key: "nom", label: "Agent" },
                { key: "ca", label: "C.A.", align: "right", render: (r) => formatCurrency(r.ca) },
                { key: "commandes", label: "Commandes", align: "right" },
                { key: "appels", label: "Appels", align: "right" },
              ]}
              rows={d.agentEval}
            />
          </ChartCard>
        </div>
      )}
    </div>
  );
}
