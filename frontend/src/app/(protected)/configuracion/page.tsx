"use client";

import { useState } from "react";
import { Shell } from "@/components/dashboard/shell";
import { ProfileTab } from "@/components/configuracion/profile-tab";
import { AppearanceTab } from "@/components/configuracion/appearance-tab";
import { useAuth } from "@/lib/auth/context";
import type { NavItem } from "@/components/dashboard/sidebar";

const navItems: NavItem[] = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/mantenimientos" },
  { label: "Reportes de averías", icon: "AlertTriangle", href: "/reportes-averias" },
  { label: "Alertas preventivas", icon: "Bell", href: "/alertas" },
  { label: "Solicitudes de extracción", icon: "FileText", href: "/solicitudes" },
  { label: "Piezas y repuestos", icon: "Package", href: "/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/reportes" },
  { label: "Configuración", icon: "Settings", href: "/configuracion" },
];

const TABS = [
  { id: "profile", label: "Perfil" },
  { id: "apariencia", label: "Apariencia" },
  { id: "vehicle-limits", label: "Límites de vehículos" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function PlaceholderTab() {
  return (
    <div className="rounded-xl border border-border bg-bg-elevated p-8 text-center">
      <p className="text-sm text-text-dim">
        Los límites de vehículos estarán disponibles próximamente.
      </p>
    </div>
  );
}

export default function ConfiguracionPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>("profile");

  return (
    <Shell
      navItems={navItems}
      activeItem="/configuracion"
      userRol={user?.rol}
    >
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Configuración</h1>
        <p className="mt-1 text-sm text-text-dim">
          Administra tu perfil y preferencias del sistema
        </p>
      </div>

      {/* Tab bar */}
      <div className="mb-6 flex gap-1 border-b border-border">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab.id
                ? "border-cyan-500 text-accent-cyan"
                : "border-transparent text-text-dim hover:text-text-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "profile" && <ProfileTab />}
      {activeTab === "apariencia" && <AppearanceTab />}
      {activeTab === "vehicle-limits" && <PlaceholderTab />}
    </Shell>
  );
}
