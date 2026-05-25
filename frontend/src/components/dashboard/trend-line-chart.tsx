"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const CHART_BLUE = "#3b82f6";
const CHART_ORANGE = "#f97316";
const CHART_TEXT = "rgba(255, 255, 255, 0.5)";
const CHART_GRID = "rgba(255, 255, 255, 0.06)";

export interface TrendDataPoint {
  month: string;
  mtbf: number;
  mttr: number;
}

export interface TrendLineChartProps {
  data: TrendDataPoint[];
  loading: boolean;
}

export function TrendLineChart({ data, loading }: TrendLineChartProps) {
  if (loading) {
    return (
      <div className="glass-card p-5">
        <div className="skeleton h-4 w-40 mb-4" />
        <div className="skeleton h-48 w-full rounded-lg" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="glass-card p-5">
        <h3 className="text-sm font-medium text-white/50 mb-4">Tendencia MTBF / MTTR</h3>
        <div className="h-48 flex items-center justify-center">
          <p className="text-white/30 text-sm">Sin datos disponibles</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-medium text-white/50 mb-4">Tendencia MTBF / MTTR</h3>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
          <XAxis
            dataKey="month"
            tick={{ fill: CHART_TEXT, fontSize: 11 }}
            axisLine={{ stroke: CHART_GRID }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: CHART_TEXT, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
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
            wrapperStyle={{ fontSize: "12px", color: CHART_TEXT }}
          />
          <Line
            type="monotone"
            dataKey="mtbf"
            stroke={CHART_BLUE}
            strokeWidth={2}
            dot={{ r: 4, fill: CHART_BLUE }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="mttr"
            stroke={CHART_ORANGE}
            strokeWidth={2}
            dot={{ r: 4, fill: CHART_ORANGE }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
