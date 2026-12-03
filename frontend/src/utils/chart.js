// Shared Recharts styling so charts follow the light/dark theme.
export const tooltipProps = {
  contentStyle: {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    boxShadow: "var(--shadow-md)",
    color: "var(--text)",
  },
  labelStyle: { color: "var(--text)", fontWeight: 600 },
  itemStyle: { color: "var(--text)" },
  cursor: { fill: "var(--surface-2)", opacity: 0.6 },
};

export const axisProps = {
  stroke: "var(--border)",
  tick: { fill: "var(--text-muted)", fontSize: 12 },
  tickLine: false,
};

export const COLORS = {
  income: "#16a34a",
  expense: "#e5484d",
  primary: "#6366f1",
  net: "#0ea5e9",
};
