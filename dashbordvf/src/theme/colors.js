// Palette validée (voir skill dataviz) : ordre catégoriel figé, ne jamais
// réordonner ni faire de cycle sur un index > 8 (repli sur "Autres").
export const CATEGORICAL = {
  light: [
    "#2a78d6", // 1 blue
    "#eb6834", // 2 orange
    "#1baf7a", // 3 aqua
    "#eda100", // 4 yellow
    "#e87ba4", // 5 magenta
    "#008300", // 6 green
    "#4a3aa7", // 7 violet
    "#e34948", // 8 red
  ],
  dark: [
    "#3987e5",
    "#d95926",
    "#199e70",
    "#c98500",
    "#d55181",
    "#008300",
    "#9085e9",
    "#e66767",
  ],
};

// Rampe séquentielle (bleu, clair -> foncé) pour l'intensité/magnitude.
export const SEQUENTIAL_BLUE = [
  "#cde2fb",
  "#9ec5f4",
  "#5598e7",
  "#2a78d6",
  "#1c5cab",
  "#104281",
];

export const STATUS = {
  good: "#0ca30c",
  warning: "#fab219",
  serious: "#ec835a",
  critical: "#d03b3b",
};

export const CHROME = {
  light: {
    surface: "#fcfcfb",
    plane: "#f9f9f7",
    textPrimary: "#0b0b0b",
    textSecondary: "#52514e",
    muted: "#898781",
    gridline: "#e1e0d9",
    baseline: "#c3c2b7",
  },
  dark: {
    surface: "#1a1a19",
    plane: "#0d0d0d",
    textPrimary: "#ffffff",
    textSecondary: "#c3c2b7",
    muted: "#898781",
    gridline: "#2c2c2a",
    baseline: "#383835",
  },
};

export function chartColors(isDark) {
  return {
    categorical: isDark ? CATEGORICAL.dark : CATEGORICAL.light,
    chrome: isDark ? CHROME.dark : CHROME.light,
  };
}
