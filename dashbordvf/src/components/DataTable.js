import React from "react";

// Table simple, accessible, en tons neutres (jamais la couleur de serie sur
// le texte) - sert de "table view" de secours a cote des graphiques.
export default function DataTable({ columns, rows, emptyLabel = "Aucune donnee." }) {
  if (!rows || rows.length === 0) {
    return (
      <p className="text-sm text-ink-secondary dark:text-ink-secondary-dark py-6 text-center">
        {emptyLabel}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-hairline dark:border-hairline-dark">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`py-2 px-2 text-xs font-medium uppercase tracking-wide text-ink-muted ${
                  col.align === "right" ? "text-right" : "text-left"
                }`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row.id ?? i}
              className="border-b border-hairline/60 dark:border-hairline-dark/60 last:border-0"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`py-2 px-2 tabular-nums ${col.align === "right" ? "text-right" : "text-left"}`}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
