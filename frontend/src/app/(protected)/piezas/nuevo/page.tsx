"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth/context";
import { useRouter } from "next/navigation";
import { createPieza } from "@/lib/piezas/api";
import { Shell } from "@/components/dashboard/shell";
import type { NavItem } from "@/components/dashboard/sidebar";

interface EconomicoUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
}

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

  // All hooks FIRST — never after early returns
  const [isClient, setIsClient] = useState(false);
  const [formData, setFormData] = useState({
    codigo: "",
    descripcion: "",
    cantidad_disponible: "",
    economico: "",
  });
  const [economicos, setEconomicos] = useState<EconomicoUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingUsers, setFetchingUsers] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const userRol = user?.rol ?? "";

  // Redirect on client only — SSR doesn't have router.push
  useEffect(() => {
    setIsClient(true);
    if (!canManage(userRol)) {
      router.push("/piezas");
    }
  }, [userRol, router]);

  // Fetch usuarios with rol=economico via maintenance endpoint
  const fetchEconomicos = useCallback(async () => {
    if (!tokens?.access) return;
    setFetchingUsers(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/economicos/`,
        {
          headers: {
            Authorization: `Bearer ${tokens.access}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error("Error al cargar económicos");
      }

      const data = await response.json();
      const economicosData = Array.isArray(data) ? data : [];
      setEconomicos(economicosData);
    } catch (err) {
      console.error("Error fetching económicos:", err);
      setError("Error al cargar la lista de económicos");
    } finally {
      setFetchingUsers(false);
    }
  }, [tokens]);

  useEffect(() => {
    if (user && tokens) {
      fetchEconomicos();
    }
  }, [user, tokens, fetchEconomicos]);

  // Guard: don't render on server, redirect if not authorized
  if (!isClient) return null;
  if (!canManage(userRol)) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const piezaData = {
        codigo: formData.codigo.trim(),
        descripcion: formData.descripcion.trim() || undefined,
        cantidad_disponible: parseInt(formData.cantidad_disponible, 10),
        economico: parseInt(formData.economico, 10),
      };

      if (isNaN(piezaData.cantidad_disponible) || piezaData.cantidad_disponible < 0) {
        throw new Error("La cantidad disponible debe ser un número válido mayor o igual a 0");
      }
      if (!formData.economico) {
        throw new Error("Debe seleccionar un económico");
      }

      await createPieza(piezaData, tokens?.access ?? "");

      setSuccess(true);
      setFormData({
        codigo: "",
        descripcion: "",
        cantidad_disponible: "",
        economico: "",
      });

      setTimeout(() => {
        router.push("/piezas");
      }, 2000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error al registrar la pieza";
      const detail = err && typeof err === "object" && "response" in err 
        ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail 
        : undefined;
      setError(detail || message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell
      navItems={navItems}
      activeItem="/piezas"
    >
      <div className="min-h-[calc(100vh-4rem)] pb-8">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Registrar Nueva Pieza</h1>
          <p className="text-sm text-white/50 mt-1">
            Complete el formulario para registrar una nueva pieza o repuesto en el
            inventario del taller
          </p>
        </div>

        {success && (
          <div className="mb-6 p-4 rounded-xl bg-green-500/10 border border-green-500/20">
            <div className="flex items-center gap-3">
              <span className="w-5 h-5 text-green-400 flex-shrink-0">✓</span>
              <p className="text-sm text-green-200">
                Pieza registrada correctamente. Redirigiendo al listado...
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <div className="flex items-center gap-3">
              <span className="w-5 h-5 text-rose-400 flex-shrink-0">⚠</span>
              <p className="text-sm text-rose-200">{error}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Código *
              </label>
              <Input
                id="codigo"
                label=""
                placeholder="Ej: PZ-001"
                value={formData.codigo}
                onChange={(e) =>
                  setFormData({ ...formData, codigo: e.target.value })
                }
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Cantidad Disponible *
              </label>
              <Input
                id="cantidad_disponible"
                label=""
                type="number"
                min="0"
                placeholder="Ej: 15"
                value={formData.cantidad_disponible}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    cantidad_disponible: e.target.value,
                  })
                }
                required
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Económico Asignado *
              </label>
              <select
                id="economico"
                value={formData.economico}
                onChange={(e) =>
                  setFormData({ ...formData, economico: e.target.value })
                }
                required
                disabled={loading || fetchingUsers || economicos.length === 0}
                className="w-full rounded-xl bg-white/5 backdrop-blur-xl border border-white/10 text-white px-4 py-4 text-sm
                  focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
                  hover:border-white/20 transition-all duration-300
                  disabled:opacity-50 disabled:cursor-not-allowed
                  [&>option]:bg-[#0d111f] [&>option]:text-white"
              >
                <option value="">
                  {fetchingUsers
                    ? "Cargando económicos..."
                    : economicos.length === 0
                      ? "No hay económicos disponibles"
                      : "Seleccione un económico"}
                </option>
                {economicos.map((eco) => (
                  <option key={eco.id} value={eco.id}>
                    {eco.username} ({eco.first_name} {eco.last_name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-white mb-2">
                Descripción
              </label>
              <textarea
                id="descripcion"
                placeholder="Descripción de la pieza (opcional)"
                value={formData.descripcion}
                onChange={(e) =>
                  setFormData({ ...formData, descripcion: e.target.value })
                }
                disabled={loading}
                rows={3}
                className="w-full rounded-xl bg-white/5 backdrop-blur-xl border border-white/10 text-white px-4 py-4 text-sm
                  focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
                  hover:border-white/20 transition-all duration-300 placeholder:text-white/30
                  disabled:opacity-50 disabled:cursor-not-allowed resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4">
            <Button
              type="submit"
              variant="gradient"
              disabled={loading}
              className="w-full lg:w-auto"
            >
              {loading ? "Registrando..." : "Registrar Pieza"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.push("/piezas")}
              className="w-full lg:w-auto"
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
