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
} from "recharts";
import { useTheme } from "../../context/ThemeContext";
import { CHROME } from "../../theme/colors";

// Une seule serie (magnitude/temps) : une seule teinte, pas de legende requise
// (le titre de la carte nomme deja la serie).
export default function SimpleBarChart({
  data,
  xKey = "label",
  yKey = "value",
  color = "#2a78d6",
  height = 260,
  valueFormatter,
  highlightIndex = -1,
  highlightColor = "#eb6834",
}) {
  const { isDark } = useTheme();
  const chrome = isDark ? CHROME.dark : CHROME.light;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ left: -12, right: 12, top: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={chrome.gridline} />
          <XAxis
            dataKey={xKey}
            tick={{ fill: chrome.muted, fontSize: 12 }}
            axisLine={{ stroke: chrome.baseline }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: chrome.muted, fontSize: 12 }}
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
          <Bar dataKey={yKey} radius={[4, 4, 0, 0]} maxBarSize={36}>
            {data.map((_, i) => (
              <Cell key={i} fill={i === highlightIndex ? highlightColor : color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
