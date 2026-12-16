import { z } from 'zod';
import { USER_ROLES } from '../constants.js';

const emailSchema = z.string().trim().toLowerCase().pipe(z.email('Email inválido').max(120));
/** Máximo 72 porque bcrypt ignora lo que sigue: más largo daría una falsa sensación de seguridad. */
const newPasswordSchema = z
  .string()
  .min(10, 'Usá al menos 10 caracteres')
  .max(72, 'Es demasiado larga');

export const createUserSchema = z.object({
  email: emailSchema,
  password: newPasswordSchema,
  role: z.enum(USER_ROLES),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

/** Sin contraseña, se conserva la que tenía. */
export const updateUserSchema = z.object({
  password: newPasswordSchema.optional(),
  role: z.enum(USER_ROLES),
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const demoLoginSchema = z.object({ role: z.enum(USER_ROLES) });
