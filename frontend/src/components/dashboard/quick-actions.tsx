"use client";

import { PlusCircle, Wrench, BarChart3 } from "lucide-react";
import Link from "next/link";
import { ROLE_RESTRICTED_ROUTES, canManage } from "@/components/auth/route-guard";

interface Action {
  label: string;
  icon: typeof PlusCircle;
  href: string;
  gradient: string;
  iconColor: string;
  hoverGlow: string;
  allowedRoles?: string[];
}

const actions: Action[] = [
  {
    label: "Registrar Vehículo",
    icon: PlusCircle,
    href: "/flota/vehiculos",
    gradient: "from-cyan-500/20 to-blue-500/10 border-cyan-500/20",
    iconColor: "text-accent-cyan",
    hoverGlow: "hover:shadow-[0_0_25px_rgba(6,182,212,0.2)]",
    allowedRoles: ["operador", "director"],
  },
  {
    label: "Crear Mantenimiento",
    icon: Wrench,
    href: "/flota/mantenimientos/nuevo",
    gradient: "from-amber-500/20 to-orange-500/10 border-amber-500/20",
    iconColor: "text-amber-400",
    hoverGlow: "hover:shadow-[0_0_25px_rgba(245,158,11,0.2)]",
  },
  {
    label: "Ver Reportes",
    icon: BarChart3,
    href: "/flota/reportes",
    gradient: "from-violet-500/20 to-purple-500/10 border-violet-500/20",
    iconColor: "text-violet-400",
    hoverGlow: "hover:shadow-[0_0_25px_rgba(139,92,246,0.2)]",
  },
];

export function QuickActions({ userRol }: { userRol?: string }) {
  const visibleActions = userRol
    ? actions.filter((action) => {
        // Check explicit allowedRoles first (new pattern)
        if (action.allowedRoles) {
          return canManage(userRol, action.allowedRoles);
        }
        // Fallback: check ROLE_RESTRICTED_ROUTES by href prefix
        for (const [prefix, allowedRoles] of Object.entries(ROLE_RESTRICTED_ROUTES)) {
          if (action.href.startsWith(prefix)) {
            return canManage(userRol, allowedRoles);
          }
        }
        return true; // no restriction for this route
      })
    : actions;

  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold text-text-primary mb-4">Acciones Rápidas</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {visibleActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              href={action.href}
              className={`glass-card p-4 flex items-center gap-3 bg-gradient-to-br ${action.gradient} border ${action.hoverGlow} hover:border-border transition-all duration-300 group`}
            >
              <div className={`p-2.5 rounded-lg bg-bg-elevated ${action.iconColor}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-text-muted group-hover:text-text-primary transition-colors">
                {action.label}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
