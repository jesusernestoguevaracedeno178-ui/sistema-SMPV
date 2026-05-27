"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAuth } from "@/lib/auth/context";
import { createAveria } from "@/lib/averias/api";
import { URGENCIA_LABELS } from "@/lib/averias/types";
import type { NivelUrgencia } from "@/lib/averias/types";
import { Shell } from "@/components/dashboard/shell";
import { canManage } from "@/components/auth/route-guard";
import type { NavItem } from "@/components/dashboard/sidebar";

interface VehiculoOption {
  id: number;
  matricula: string;
  modelo: string;
}

type VehiculoResult = { id: number; matricula: string; modelo: string };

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

export default function NuevoReporteAveriaPage() {
  const { user, tokens } = useAuth();
  const router = useRouter();

  const canCreate =
    canManage(user?.rol ?? "", ["operador", "tecnico", "director"]);

  useEffect(() => {
    if (!canCreate) {
      router.push("/reportes-averias");
    }
  }, [canCreate, router]);

  const [vehiculos, setVehiculos] = useState<VehiculoOption[]>([]);
  const [loadingVehiculos, setLoadingVehiculos] = useState(true);

  const [formData, setFormData] = useState({
    vehiculo: "",
    nivel_urgencia: "" as NivelUrgencia | "",
    descripcion: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Fetch vehicles for the dropdown
  useEffect(() => {
    if (!tokens?.access) return;
    const API_URL =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    fetch(`${API_URL}/api/vehiculos/`, {
      headers: {
        Authorization: `Bearer ${tokens.access}`,
        "Content-Type": "application/json",
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setVehiculos(
          (data.results || []).map((v: VehiculoResult) => ({
            id: v.id,
            matricula: v.matricula,
            modelo: v.modelo,
          })),
        );
        setLoadingVehiculos(false);
      })
      .catch(() => {
        setLoadingVehiculos(false);
      });
  }, [tokens]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokens?.access) return;

    if (!formData.vehiculo || !formData.nivel_urgencia) {
      setError("Vehículo y nivel de urgencia son obligatorios.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await createAveria(
        {
          vehiculo: Number(formData.vehiculo),
          nivel_urgencia: formData.nivel_urgencia as NivelUrgencia,
          descripcion: formData.descripcion || undefined,
        },
        tokens.access,
      );
      setSuccess(true);
      setTimeout(() => router.push("/reportes-averias"), 1500);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al crear el reporte de avería",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell
      navItems={navItems}
      activeItem="/reportes-averias"
      userRol={user?.rol}
    >
      <div className="min-h-[calc(100vh-4rem)] pb-8">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Back button */}
        <button
          type="button"
          onClick={() => router.push("/reportes-averias")}
          className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary mb-6 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a reportes de avería
        </button>

        <h1 className="text-2xl font-bold text-text-primary mb-8">
          Reportar Avería
        </h1>

        {success && (
          <div
            className="mb-6 flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10
              px-4 py-3 text-sm text-green-400"
          >
            <AlertTriangle className="h-5 w-5 shrink-0" />
            Reporte de avería creado con éxito. Redirigiendo...
          </div>
        )}

        {error && (
          <div
            className="mb-6 flex items-center gap-3 rounded-xl border border-border bg-bg-elevated
              px-4 py-3 text-sm text-red-400"
          >
            <AlertTriangle className="h-5 w-5 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <Select
            label="Vehículo *"
            id="vehiculo"
            value={formData.vehiculo}
            onChange={(e) =>
              setFormData({ ...formData, vehiculo: e.target.value })
            }
            error={!formData.vehiculo && error ? "Selecciona un vehículo" : undefined}
          >
            <option value="">
              {loadingVehiculos
                ? "Cargando vehículos..."
                : "Seleccionar vehículo"}
            </option>
            {vehiculos.map((v) => (
              <option key={v.id} value={v.id}>
                {v.matricula} — {v.modelo}
              </option>
            ))}
          </Select>

          <Select
            label="Nivel de Urgencia *"
            id="nivel_urgencia"
            value={formData.nivel_urgencia}
            onChange={(e) =>
              setFormData({
                ...formData,
                nivel_urgencia: e.target.value as NivelUrgencia,
              })
            }
            error={
              !formData.nivel_urgencia && error
                ? "Selecciona un nivel de urgencia"
                : undefined
            }
          >
            <option value="">Seleccionar urgencia</option>
            {(
              Object.entries(URGENCIA_LABELS) as [NivelUrgencia, string][]
            ).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>

          <Input
            label="Descripción"
            id="descripcion"
            placeholder="Describe la avería (opcional)"
            value={formData.descripcion}
            onChange={(e) =>
              setFormData({ ...formData, descripcion: e.target.value })
            }
          />

          <div className="flex items-center gap-3">
            <Button
              type="submit"
              variant="gradient"
              disabled={loading || success}
            >
              {loading ? "Creando..." : "Reportar Avería"}
            </Button>
            <Button
              variant="secondary"
              type="button"
              onClick={() => router.push("/reportes-averias")}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </div>
    </div>
    </Shell>
  );
}
