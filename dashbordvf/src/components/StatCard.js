import React from "react";

// Carte KPI : le nombre reste toujours en encre neutre (jamais dans une
// couleur de serie) ; l'icone porte l'identite visuelle du module.
export default function StatCard({ label, value, icon: Icon, hint, accent = "#2a78d6" }) {
  return (
    <div className="rounded-xl border border-hairline dark:border-hairline-dark bg-surface dark:bg-surface-dark p-4 flex items-start gap-3">
      {Icon && (
        <div
          className="shrink-0 rounded-lg p-2"
          style={{ backgroundColor: `${accent}1a`, color: accent }}
        >
          <Icon size={20} strokeWidth={2} />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-primary dark:text-ink-primary-dark">
          {value}
        </p>
        {hint && <p className="mt-0.5 text-xs text-ink-secondary dark:text-ink-secondary-dark">{hint}</p>}
      </div>
    </div>
  );
}
