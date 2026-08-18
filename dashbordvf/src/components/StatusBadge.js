import React from "react";
import { STATUS } from "../theme/colors";

// Couleur + icone + libelle toujours ensemble : jamais la couleur seule.
const TONE_HEX = {
  good: STATUS.good,
  warning: STATUS.warning,
  serious: STATUS.serious,
  critical: STATUS.critical,
  neutral: "#898781",
};

export default function StatusBadge({ label, tone = "neutral" }) {
  const hex = TONE_HEX[tone] || TONE_HEX.neutral;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium"
      style={{ backgroundColor: `${hex}1f`, color: hex }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: hex }} />
      {label}
    </span>
  );
}
