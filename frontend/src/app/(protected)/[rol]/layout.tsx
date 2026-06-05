"use client";

import { use } from "react";
import { usePathname } from "next/navigation";
import { Shell } from "@/components/dashboard/shell";
import { getNavItems } from "@/lib/navigation";
import { useAuth } from "@/lib/auth/context";

export default function RolLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ rol: string }>;
}) {
  const { rol } = use(params);
  const pathname = usePathname();
  const navItems = getNavItems(rol);
  const { user } = useAuth();

  return (
    <Shell navItems={navItems} activeItem={pathname} userRol={user?.rol}>
      {children}
    </Shell>
  );
}
