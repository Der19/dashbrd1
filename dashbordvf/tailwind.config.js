/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./public/index.html",
    "./src/**/*.{js,jsx,ts,tsx,html}",
  ],
  theme: {
    extend: {
      colors: {
        surface: { DEFAULT: "#fcfcfb", dark: "#1a1a19" },
        plane: { DEFAULT: "#f9f9f7", dark: "#0d0d0d" },
        ink: {
          primary: { DEFAULT: "#0b0b0b", dark: "#ffffff" },
          secondary: { DEFAULT: "#52514e", dark: "#c3c2b7" },
          muted: "#898781",
        },
        hairline: { DEFAULT: "#e1e0d9", dark: "#2c2c2a" },
        baseline: { DEFAULT: "#c3c2b7", dark: "#383835" },
      },
    },
  },
  plugins: [],
};
