import { z } from 'zod';

export const loginSchema = z.object({
  // Primero se limpia (espacios, mayúsculas) y después se valida el formato:
  // z.email() solo no recorta los espacios antes de validar.
  email: z.string().trim().toLowerCase().pipe(z.email('Email inválido')),
  // En el login no se validan reglas de contraseña: eso da pistas a un atacante.
  password: z.string().min(1, 'Escribí la contraseña').max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;
