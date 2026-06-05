"use client";

import { useState } from "react";
import { ProfileTab } from "@/components/configuracion/profile-tab";
import { AppearanceTab } from "@/components/configuracion/appearance-tab";
import { VehicleLimitsTab } from "@/components/configuracion/vehicle-limits-tab";
import { useAuth } from "@/lib/auth/context";

const TABS = [
  { id: "profile", label: "Perfil" },
  { id: "apariencia", label: "Apariencia" },
  { id: "vehicle-limits", label: "Límites de vehículos" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function ConfiguracionPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>("profile");

  return (
    <>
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
      {activeTab === "vehicle-limits" && <VehicleLimitsTab />}
    </>
  );
}
