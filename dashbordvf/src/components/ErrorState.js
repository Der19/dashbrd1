import React from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import { STATUS } from "../theme/colors";

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center px-4">
      <AlertTriangle size={28} color={STATUS.critical} />
      <p className="text-sm text-ink-secondary dark:text-ink-secondary-dark max-w-md">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-hairline dark:border-hairline-dark px-3 py-1.5 text-sm font-medium hover:bg-plane dark:hover:bg-plane-dark transition-colors"
        >
          <RotateCw size={14} /> Reessayer
        </button>
      )}
    </div>
  );
}
