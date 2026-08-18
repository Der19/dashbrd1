import React from "react";
import { Loader2 } from "lucide-react";

export default function Loader({ label = "Chargement..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-ink-secondary dark:text-ink-secondary-dark">
      <Loader2 className="animate-spin" size={28} />
      <p className="text-sm">{label}</p>
    </div>
  );
}
