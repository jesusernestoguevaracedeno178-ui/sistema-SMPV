"use client";

import { Truck, Bell, Wrench, CheckCircle2, Fuel, DollarSign, type LucideIcon } from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  Truck,
  Bell,
  Wrench,
  CheckCircle2,
  Fuel,
  DollarSign,
};

export interface KpiCardProps {
  label: string;
  value: number;
  icon: string;
  color: "cyan" | "amber" | "rose" | "emerald" | "violet" | "orange";
  /** Optional suffix displayed after the value (e.g. "%", "L/100km") */
  suffix?: string;
  trend?: {
    direction: "up" | "down";
    value: string;
  };
  /** Mini sparkline data points (0-1 normalized, last point first for symmetry) */
  sparkline?: number[];
}

const colorConfig: Record<string, { border: string; glow: string; iconBg: string; iconColor: string; trendUp: string; trendDown: string }> = {
  cyan: {
    border: "border-cyan-500/30",
    glow: "shadow-[0_0_20px_rgba(6,182,212,0.15)]",
    iconBg: "bg-cyan-500/10",
    iconColor: "text-accent-cyan",
    trendUp: "text-accent-cyan",
    trendDown: "text-accent-cyan",
  },
  amber: {
    border: "border-amber-500/30",
    glow: "shadow-[0_0_20px_rgba(245,158,11,0.15)]",
    iconBg: "bg-amber-500/10",
    iconColor: "text-amber-400",
    trendUp: "text-amber-400",
    trendDown: "text-amber-400",
  },
  rose: {
    border: "border-rose-500/30",
    glow: "shadow-[0_0_20px_rgba(244,63,94,0.15)]",
    iconBg: "bg-rose-500/10",
    iconColor: "text-rose-400",
    trendUp: "text-rose-400",
    trendDown: "text-rose-400",
  },
  emerald: {
    border: "border-emerald-500/30",
    glow: "shadow-[0_0_20px_rgba(16,185,129,0.15)]",
    iconBg: "bg-emerald-500/10",
    iconColor: "text-emerald-400",
    trendUp: "text-emerald-400",
    trendDown: "text-emerald-400",
  },
  violet: {
    border: "border-violet-500/30",
    glow: "shadow-[0_0_20px_rgba(139,92,246,0.15)]",
    iconBg: "bg-violet-500/10",
    iconColor: "text-violet-400",
    trendUp: "text-violet-400",
    trendDown: "text-violet-400",
  },
  orange: {
    border: "border-orange-500/30",
    glow: "shadow-[0_0_20px_rgba(249,115,22,0.15)]",
    iconBg: "bg-orange-500/10",
    iconColor: "text-orange-400",
    trendUp: "text-orange-400",
    trendDown: "text-orange-400",
  },
};

export function KpiCard({ label, value, icon, color, suffix, trend, sparkline }: KpiCardProps) {
  const IconComponent = iconMap[icon] || Truck;
  const colors = colorConfig[color];

  return (
    <div
      data-testid={`kpi-card-${label.toLowerCase().replace(/\s+/g, "-")}`}
      className={`glass-card p-5 ${colors.border} ${colors.glow} hover:border-border transition-all duration-300`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="space-y-1 flex-1 min-w-0">
          <p className="text-sm text-text-muted font-medium truncate">{label}</p>
          <p className="text-3xl font-bold text-text-primary tabular-nums">
            {value.toLocaleString()}
            {suffix && <span className="text-lg text-text-dim ml-0.5">{suffix}</span>}
          </p>
        </div>
        <div className={`p-2.5 rounded-lg ${colors.iconBg}`}>
          <IconComponent className={`w-5 h-5 ${colors.iconColor}`} />
        </div>
      </div>

      <div className="flex items-center justify-between">
        {trend ? (
          <span className={`text-xs font-medium flex items-center gap-1 ${trend.direction === "up" ? colors.trendUp : colors.trendDown}`}>
            {trend.direction === "up" ? "↑" : "↓"} {trend.value}
          </span>
        ) : (
          <span />
        )}

        {sparkline && sparkline.length > 0 && (
          <svg
            className="h-8 w-20"
            viewBox={`0 0 ${sparkline.length - 1} 1`}
            preserveAspectRatio="none"
            data-testid="kpi-sparkline"
          >
            <polyline
              points={sparkline.map((val, i) => `${i},${1 - val}`).join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="0.05"
              className={colors.iconColor}
              opacity={0.5}
            />
          </svg>
        )}
      </div>
    </div>
  );
}
