"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/context";

export default function HomeRedirect() {
  const router = useRouter();
  const { isAuthenticated, isValidating, user } = useAuth();

  useEffect(() => {
    if (isValidating) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    router.replace(`/${user?.rol ?? "director"}`);
  }, [isAuthenticated, isValidating, router, user]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#050a14]">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
    </div>
  );
}
