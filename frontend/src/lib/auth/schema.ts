import { z } from "zod";

export const loginSchema = z.object({
  username: z
    .string({ error: "El usuario es obligatorio" })
    .min(3, { error: "El usuario debe tener al menos 3 caracteres" })
    .max(50, { error: "El usuario debe tener como máximo 50 caracteres" })
    .regex(/^[a-zA-Z0-9._-]+$/, { error: "El usuario solo puede contener letras, números, puntos, guiones bajos o guiones" }),
  password: z
    .string({ error: "La contraseña es obligatoria" })
    .min(8, { error: "La contraseña debe tener al menos 8 caracteres" })
    .max(128, { error: "La contraseña debe tener como máximo 128 caracteres" }),
});

export type LoginInput = z.infer<typeof loginSchema>;
