import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  LabelList,
} from "recharts";
import { useTheme } from "../../context/ThemeContext";
import { CHROME } from "../../theme/colors";

// Repartition d'une entite par categorie (statut, type...) : barres
// horizontales, une couleur fixe par categorie (fournie par l'appelant),
// avec libelle direct sur chaque barre -> l'identite ne repose jamais sur la
// seule couleur.
export default function BreakdownBarChart({ data, height, valueFormatter }) {
  const { isDark } = useTheme();
  const chrome = isDark ? CHROME.dark : CHROME.light;
  const h = height || Math.max(120, data.length * 40);

  return (
    <div style={{ width: "100%", height: h }}>
      <ResponsiveContainer>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ left: 8, right: 24, top: 4, bottom: 4 }}
        >
          <CartesianGrid horizontal={false} stroke={chrome.gridline} />
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="label"
            width={130}
            tick={{ fill: chrome.textSecondary, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: chrome.gridline, opacity: 0.5 }}
            formatter={(v) => (valueFormatter ? valueFormatter(v) : v)}
            contentStyle={{
              backgroundColor: chrome.surface,
              border: `1px solid ${chrome.gridline}`,
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: chrome.textPrimary }}
          />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={22}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.color} />
            ))}
            <LabelList
              dataKey="value"
              position="right"
              formatter={(v) => (valueFormatter ? valueFormatter(v) : v)}
              style={{ fill: chrome.textPrimary, fontSize: 12, fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
