"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth/context";
import { useRouter } from "next/navigation";
import { createPieza } from "@/lib/piezas/api";
import { PiezaForm } from "@/components/piezas/PiezaForm";
import { Shell } from "@/components/dashboard/shell";
import type { NavItem } from "@/components/dashboard/sidebar";
import type { PiezaFormData } from "@/lib/piezas/types";

const CAN_MANAGE_ROLES = ["economico", "director"];

function canManage(rol: string): boolean {
  return CAN_MANAGE_ROLES.includes(rol.toLowerCase());
}

const navItems: NavItem[] = [
  { label: "Dashboard", icon: "LayoutDashboard", href: "/" },
  { label: "Vehículos", icon: "Truck", href: "/vehiculos" },
  { label: "Mantenimientos", icon: "Wrench", href: "/mantenimientos" },
  {
    label: "Reportes de averías",
    icon: "AlertTriangle",
    href: "/reportes-averias",
  },
  { label: "Alertas preventivas", icon: "Bell", href: "/alertas" },
  { label: "Solicitudes de extracción", icon: "FileText", href: "/solicitudes" },
  { label: "Piezas y repuestos", icon: "Package", href: "/piezas" },
  { label: "Usuarios y roles", icon: "Users", href: "/usuarios" },
  { label: "Reportes", icon: "BarChart3", href: "/reportes" },
  { label: "Configuración", icon: "Settings", href: "/configuracion" },
];

export default function NuevaPiezaPage() {
  const { user, tokens } = useAuth();
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const userRol = user?.rol ?? "";
  const token = tokens?.access ?? "";

  useEffect(() => {
    setIsClient(true);
    if (!canManage(userRol)) {
      router.push("/piezas");
    }
  }, [userRol, router]);

  if (!isClient) return null;
  if (!canManage(userRol)) return null;

  const handleSubmit = async (data: PiezaFormData) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await createPieza(data, token);
      setTimeout(() => {
        router.push("/piezas");
      }, 2000);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error al registrar la pieza";
      const detail =
        err && typeof err === "object" && "response" in err
          ? (
              err as {
                response?: { data?: { detail?: string } };
              }
            ).response?.data?.detail
          : undefined;
      setSubmitError(detail || message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Shell navItems={navItems} activeItem="/piezas">
      <div className="min-h-[calc(100vh-4rem)] pb-8">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <PiezaForm
            onSubmit={handleSubmit}
            mode="create"
            token={token}
            loading={submitting}
            onCancel={() => router.push("/piezas")}
          />
          {submitError && (
            <div className="mt-4 p-4 rounded-xl bg-bg-elevated border border-border">
              <div className="flex items-center gap-3">
                <span className="w-5 h-5 text-rose-400 flex-shrink-0">⚠</span>
                <p className="text-sm text-rose-200">{submitError}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
