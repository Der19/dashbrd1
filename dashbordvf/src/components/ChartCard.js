import React from "react";

export default function ChartCard({ title, subtitle, action, children, className = "" }) {
  return (
    <div
      className={`rounded-xl border border-hairline dark:border-hairline-dark bg-surface dark:bg-surface-dark p-4 ${className}`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-ink-primary dark:text-ink-primary-dark">{title}</h3>
          {subtitle && (
            <p className="text-xs text-ink-secondary dark:text-ink-secondary-dark mt-0.5">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
