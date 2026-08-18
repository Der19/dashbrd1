import React from "react";

export default function Tabs({ tabs, active, onChange }) {
  return (
    <div className="border-b border-hairline dark:border-hairline-dark overflow-x-auto">
      <div className="flex gap-1 min-w-max">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition-colors ${
              active === t.key
                ? "border-[#2a78d6] text-ink-primary dark:text-ink-primary-dark"
                : "border-transparent text-ink-secondary dark:text-ink-secondary-dark hover:text-ink-primary dark:hover:text-ink-primary-dark"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
