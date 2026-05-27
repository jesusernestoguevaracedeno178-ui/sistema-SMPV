"use client";

import { useState, type FormEvent, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Car, Shield, User, Lock, Eye, EyeOff } from "lucide-react";
import { loginSchema } from "@/lib/auth/schema";
import { useAuth } from "@/lib/auth/context";
import { ROLE_RESTRICTED_ROUTES } from "@/components/auth/route-guard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PasswordStrengthIndicator } from "@/components/ui/password-strength-indicator";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isLoading, error, clearError, isAuthenticated, isValidating, user } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showPassword, setShowPassword] = useState(false);

  // Redirect if already authenticated (after mount validation completes)
  useEffect(() => {
    if (isAuthenticated && !isValidating) {
      const from = searchParams.get("from");
      const target = from ? decodeURIComponent(from) : "/";

      // Check if target path is restricted for this user's role
      let allowed = true;
      if (target !== "/" && user) {
        for (const [prefix, allowedRoles] of Object.entries(ROLE_RESTRICTED_ROUTES)) {
          if (target.startsWith(prefix) && !allowedRoles.includes(user.rol)) {
            allowed = false;
            break;
          }
        }
      }

      router.push(allowed ? target : "/");
    }
  }, [isAuthenticated, isValidating, router, searchParams, user]);

  // Clear API error when user starts typing again
  useEffect(() => {
    if (error) clearError();
  }, [username, password, clearError]);

  const validateField = (name: string) => {
    const result = loginSchema.safeParse({ username, password });
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      return (errors[name as keyof typeof errors]?.[0]) ?? "";
    }
    return "";
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateField(field);
    setFieldErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Validate all fields
    const result = loginSchema.safeParse({ username, password });
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      setFieldErrors({
        username: errors.username?.[0] ?? "",
        password: errors.password?.[0] ?? "",
      });
      setTouched({ username: true, password: true });
      return;
    }

    try {
      await login({ username, password });
      // Redirect is handled by useEffect when isAuthenticated becomes true
    } catch {
      // Error is set in AuthContext
    }
  };

  const containerVariants = {
    hidden: {},
    visible: {
      transition: { staggerChildren: 0.1, delayChildren: 0.2 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
  } as const;

  return (
    <div className="flex min-h-screen">
      {/* ===== LEFT PANEL — Brand ===== */}
      <motion.div
        className="hidden md:flex md:w-[55%] relative overflow-hidden bg-bg-elevated"
        initial={{ opacity: 0, x: -60 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        {/* Decorative blue shapes */}
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-accent-blue/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-accent-blue/10 blur-3xl" />

        {/* Centered content */}
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-12">
          <motion.div
            className="flex flex-col items-center"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
          >
            <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-500/25">
              <Car className="h-12 w-12 text-text-primary" />
            </div>
            <h1 className="text-5xl font-bold tracking-tight text-text-primary">
              SMPV
            </h1>
            <p className="mt-3 text-center text-sm font-medium uppercase tracking-[0.2em] text-text-muted">
              Sistema de Mantenimiento
              <br />
              Preventivo de Vehículos
            </p>
          </motion.div>
        </div>

        {/* Footer left */}
        <div className="absolute bottom-6 left-8 z-10 flex items-center gap-2 text-xs text-text-dim">
          <Shield className="h-3.5 w-3.5" />
          <span>Seguridad • Eficiencia • Prevención</span>
        </div>
      </motion.div>

      {/* ===== RIGHT PANEL — Form ===== */}
      <motion.div
        className="relative flex w-full md:w-[45%] overflow-hidden"
        style={{
          background: "var(--header-bg)",
          clipPath: "polygon(8% 0, 100% 0, 100% 100%, 0 100%)",
        }}
        initial={{ opacity: 0, x: 60 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        {/* Car silhouette background */}
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.04]">
          <Car className="h-[500px] w-[500px] text-text-primary" />
        </div>

        {/* Overlay blur */}
        <div className="absolute inset-0 backdrop-blur-[2px]" />

        {/* Content */}
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-8 py-12">
          {/* Mobile header (visible only on small screens) */}
          <div className="mb-10 flex flex-col items-center md:hidden">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-500/25">
              <Car className="h-8 w-8 text-text-primary" />
            </div>
            <h1 className="text-3xl font-bold text-text-primary">SMPV</h1>
            <p className="mt-1 text-center text-xs font-medium uppercase tracking-[0.15em] text-text-muted">
              Sistema de Mantenimiento Preventivo de Vehículos
            </p>
          </div>

          <motion.div
            className="w-full max-w-sm"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Glassmorphism card */}
            <div className="rounded-2xl border border-border bg-bg-elevated p-8 backdrop-blur-xl">
              <motion.div variants={itemVariants} className="mb-6 text-center">
                <h2 className="text-2xl font-bold text-text-primary">Iniciar Sesión</h2>
                <p className="mt-1 text-sm text-text-muted">
                  Ingresá tus credenciales para continuar
                </p>
              </motion.div>

              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                {error && (
                  <motion.div
                    variants={itemVariants}
                    className="rounded-xl border border-border bg-bg-elevated px-4 py-3 text-sm text-red-400 backdrop-blur-sm"
                    role="alert"
                  >
                    {error}
                  </motion.div>
                )}

                <motion.div variants={itemVariants}>
                  <Input
                    label="Usuario"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    onBlur={() => handleBlur("username")}
                    error={touched.username ? fieldErrors.username : undefined}
                    placeholder="usuario"
                    autoComplete="username"
                    disabled={isLoading}
                    variant="premium"
                    leftIcon={<User className="h-4 w-4" />}
                  />
                </motion.div>

                <motion.div variants={itemVariants}>
                  <Input
                    label="Contraseña"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => handleBlur("password")}
                    error={touched.password ? fieldErrors.password : undefined}
                    placeholder="********"
                    autoComplete="current-password"
                    disabled={isLoading}
                    variant="premium"
                    leftIcon={<Lock className="h-4 w-4" />}
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex={-1}
                        className="flex items-center justify-center bg-transparent border-0 p-0 cursor-pointer text-inherit"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    }
                  />
                  <PasswordStrengthIndicator password={password} />
                </motion.div>

                <motion.div variants={itemVariants}>
                  <Button
                    type="submit"
                    variant="gradient"
                    loading={isLoading}
                    className="w-full"
                  >
                    {isLoading ? "Ingresando..." : "Iniciar Sesión"}
                  </Button>
                </motion.div>

              </form>
            </div>
          </motion.div>
        </div>

        {/* Footer right */}
        <div className="absolute bottom-6 right-8 z-10 text-xs text-text-dim">
          © {new Date().getFullYear()} SMPV. Todos los derechos reservados.
        </div>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
