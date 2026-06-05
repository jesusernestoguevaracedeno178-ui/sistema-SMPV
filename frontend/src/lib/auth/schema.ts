import { z } from "zod";
import { passwordStrength } from "./password-strength";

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

export const userCreateSchema = z.object({
  username: z.string().min(1, { error: "El nombre de usuario es requerido" }),
  email: z.string().min(1, { error: "El email es requerido" }),
  password: z.string().min(1, { error: "La contraseña es requerida" }),
  rol: z.string(),
}).refine(
  (data) => !data.password || passwordStrength(data.password).valid,
  { message: "La contraseña no cumple con los requisitos de seguridad", path: ["password"] }
);

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, { error: "La contraseña actual es requerida" }),
  newPassword: z.string().min(1, { error: "La nueva contraseña es requerida" }),
  confirmPassword: z.string().min(1, { error: "Debe confirmar la nueva contraseña" }),
}).refine(
  (data) => data.newPassword === data.confirmPassword,
  { message: "Las contraseñas no coinciden", path: ["confirmPassword"] }
).refine(
  (data) => !data.newPassword || passwordStrength(data.newPassword).valid,
  { message: "La contraseña no cumple con los requisitos de seguridad", path: ["newPassword"] }
);

export type LoginInput = z.infer<typeof loginSchema>;
export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
