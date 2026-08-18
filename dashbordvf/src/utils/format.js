const numberFmt = new Intl.NumberFormat("fr-FR");

export function formatNumber(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return numberFmt.format(n);
}

export function formatCurrency(n, currency = "XOF") {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${formatNumber(n)} ${currency}`;
  }
}

export function formatPercent(n, digits = 1) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return `${Number(n).toFixed(digits)}%`;
}

export function formatCompactNumber(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
