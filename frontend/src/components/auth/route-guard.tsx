"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/context";
import { NAV_ACCESS_CONFIG } from "@/lib/navigation";
import { ShieldOff } from "lucide-react";

export { NAV_ACCESS_CONFIG };

const ROLE_RESTRICTED_ROUTES: Record<string, string[]> = {
  "/flota/usuarios": ["director"],
  "/flota/mantenimientos/nuevo": ["tecnico", "director"],
  "/flota/reportes-averias/nuevo": ["operador", "tecnico", "director"],
};

export { ROLE_RESTRICTED_ROUTES };

const ROLE_LABEL_MAP: Record<string, string> = {
  director: "Director",
  tecnico: "Técnico",
  operador: "Operador",
  economico: "Económico",
};

/**
 * Check if a user role has permission for a set of allowed roles.
 * Pure function — no side effects.
 */
export function canManage(
  userRol: string,
  allowedRoles: string[],
): boolean {
  return allowedRoles.map((r) => r.toLowerCase()).includes(userRol.toLowerCase());
}

function formatRoleList(roles: string[]): string {
  const labels = roles.map((r) => ROLE_LABEL_MAP[r.toLowerCase()] || r);
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} o ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")} o ${labels[labels.length - 1]}`;
}

function ForbiddenPage({ allowedRoles }: { allowedRoles: string[] }) {
  const roleList = formatRoleList(allowedRoles);
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050a14]">
      <div className="text-center max-w-md mx-4 p-8 rounded-xl border border-rose-500/20 bg-rose-500/5">
        <ShieldOff className="w-12 h-12 text-rose-400 mx-auto mb-4" />
        <h1 className="text-xl font-semibold text-text-primary mb-2">Acceso Denegado</h1>
        <p className="text-sm text-text-primary/60">
          No tenés permisos para acceder a esta sección.{" "}
          Solo los usuarios con rol {roleList} pueden acceder aquí.
        </p>
      </div>
    </div>
  );
}

export default function RouteGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isValidating, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isValidating && !isAuthenticated) {
      const from = encodeURIComponent(pathname);
      router.replace(`/login?from=${from}`);
    }
  }, [isAuthenticated, isValidating, pathname, router]);

  if (isValidating) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // Check role-based restrictions
  // Normalize pathname by stripping the /{rol} prefix so config keys like
  // "/flota/usuarios" match actual paths like "/economico/flota/usuarios"
  const normalizedPath = pathname.replace(/^\/[^/]+/, "");
  for (const [prefix, allowedRoles] of Object.entries(ROLE_RESTRICTED_ROUTES)) {
    if (normalizedPath.startsWith(prefix) || pathname.startsWith(prefix)) {
      if (!user || !allowedRoles.includes(user.rol)) {
        return <ForbiddenPage allowedRoles={allowedRoles} />;
      }
      break;
    }
  }

  return <>{children}</>;
}
