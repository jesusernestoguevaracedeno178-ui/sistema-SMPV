"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const PIE_COLORS = ["#22c55e", "#eab308", "#ef4444"];

export interface FleetPieData {
  label: string;
  count: number;
}

export interface FleetPieChartProps {
  data: FleetPieData[];
  loading: boolean;
}

export function FleetPieChart({ data, loading }: FleetPieChartProps) {
  if (loading) {
    return (
      <div className="glass-card p-5">
        <div className="skeleton h-4 w-36 mb-4" />
        <div className="skeleton h-48 w-full rounded-lg" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="glass-card p-5">
        <h3 className="text-sm font-medium text-white/50 mb-4">Distribución de Flota</h3>
        <div className="h-48 flex items-center justify-center">
          <p className="text-white/30 text-sm">Sin datos disponibles</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-medium text-white/50 mb-4">Distribución de Flota</h3>
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            dataKey="count"
            nameKey="label"
          >
            {data.map((entry, index) => (
              <Cell
                key={entry.label}
                fill={PIE_COLORS[index % PIE_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: "rgba(11, 15, 26, 0.95)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "8px",
              color: "#fff",
              fontSize: "12px",
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", color: "rgba(255, 255, 255, 0.5)" }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
