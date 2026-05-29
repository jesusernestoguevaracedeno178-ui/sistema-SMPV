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
import { InfoPopover } from "@/components/ui/info-popover";
import type { MetricKey } from "@/components/ui/info-popover";

const CHART_BLUE = "#3b82f6";
const CHART_ORANGE = "#f97316";
const CHART_TEXT = "var(--text-muted)";
const CHART_GRID = "var(--border-subtle)";

export interface TrendDataPoint {
  month: string;
  mtbf: number;
  mttr: number;
}

export interface TrendLineChartProps {
  data: readonly Record<string, unknown>[];
  loading: boolean;
  title?: string;
  xDataKey?: string;
  dataKey?: string;
  color?: string;
  yLabel?: string;
  metric?: MetricKey;
}

export function TrendLineChart({
  data,
  loading,
  title,
  xDataKey,
  dataKey,
  color,
  yLabel,
  metric,
}: TrendLineChartProps) {
  const isGeneric = dataKey !== undefined;
  const displayTitle = title ?? "Tendencia MTBF / MTTR";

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
        <div className="flex items-center gap-1.5 mb-4">
          <h3 className="text-sm font-medium text-text-muted">{displayTitle}</h3>
          {metric && <InfoPopover metric={metric} />}
        </div>
        <div className="h-48 flex items-center justify-center">
          <p className="text-text-dim text-sm">Sin datos disponibles</p>
        </div>
      </div>
    );
  }

  const chartColor = color ?? CHART_BLUE;
  const chartXKey = xDataKey ?? (isGeneric ? "nombre" : "month");

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-1.5 mb-4">
        <h3 className="text-sm font-medium text-text-muted">{displayTitle}</h3>
        {metric && <InfoPopover metric={metric} />}
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
          <XAxis
            dataKey={chartXKey}
            tick={{ fill: CHART_TEXT, fontSize: 11 }}
            axisLine={{ stroke: CHART_GRID }}
            tickLine={false}
          />
          <YAxis
            label={
              yLabel
                ? {
                    value: yLabel,
                    angle: -90,
                    position: "insideLeft",
                    style: { fill: CHART_TEXT, fontSize: 11 },
                  }
                : undefined
            }
            tick={{ fill: CHART_TEXT, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              color: "var(--text-primary)",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", color: CHART_TEXT }} />
          {isGeneric ? (
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={chartColor}
              strokeWidth={2}
              dot={{ r: 4, fill: chartColor }}
              activeDot={{ r: 6 }}
            />
          ) : (
            <>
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
            </>
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
