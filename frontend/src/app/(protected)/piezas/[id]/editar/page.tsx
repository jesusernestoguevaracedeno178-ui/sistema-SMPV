"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth/context";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { getPiezaById, updatePieza } from "@/lib/piezas/api";
import { PiezaForm } from "@/components/piezas/PiezaForm";
import { Shell } from "@/components/dashboard/shell";
import type { NavItem } from "@/components/dashboard/sidebar";
import type { PiezaFormData } from "@/lib/piezas/types";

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

export default function EditarPiezaPage() {
  const { user, tokens } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const piezaId = Number(params.id);

  const [initialData, setInitialData] = useState<PiezaFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const token = tokens?.access ?? "";

  useEffect(() => {
    if (!token || !piezaId) return;

    setLoading(true);
    setError(null);

    getPiezaById(piezaId, token)
      .then((pieza) => {
        setInitialData({
          codigo: pieza.codigo,
          descripcion: pieza.descripcion,
          cantidad_disponible: pieza.cantidadDisponible,
          economico: pieza.economicoId,
        });
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message || "Error al cargar la pieza");
        setLoading(false);
      });
  }, [piezaId, token]);

  // Redirect to list if not a valid ID or auth token missing
  if (!piezaId || (!loading && !token)) {
    router.push("/piezas");
    return null;
  }

  const handleSubmit = async (data: PiezaFormData) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await updatePieza(piezaId, data, token);
      setTimeout(() => {
        router.push("/piezas");
      }, 2000);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error al actualizar la pieza";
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
    <Shell navItems={navItems} activeItem="/piezas" userRol={user?.rol}>
      <div className="min-h-[calc(100vh-4rem)] pb-8">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          {loading && (
            <div className="flex items-center justify-center py-16">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-text-muted">Cargando pieza...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-bg-elevated border border-border">
              <div className="flex items-center gap-3">
                <span className="w-5 h-5 text-rose-400 flex-shrink-0">⚠</span>
                <p className="text-sm text-rose-200">{error}</p>
              </div>
            </div>
          )}

          {!loading && !error && initialData && (
            <PiezaForm
              onSubmit={handleSubmit}
              mode="edit"
              token={token}
              initialData={initialData}
              loading={submitting}
              onCancel={() => router.push("/piezas")}
            />
          )}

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
