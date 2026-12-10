import { z } from 'zod';

/**
 * Variables de entorno validadas al arrancar. Si falta algo o tiene un formato raro,
 * la API no arranca y dice exactamente qué está mal, en vez de fallar más tarde.
 */
const DEV_JWT_SECRET = 'solo-para-desarrollo-cambiar-en-produccion';
/** Mismos valores que .env.example: son de la demo, no secretos. */
const DEV_DEMO_PASSWORDS = { admin: 'demo-admin-1234', kitchen: 'demo-cocina-1234' };

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MONGODB_URI: z.string().startsWith('mongodb').default('mongodb://localhost:27018/comanda'),
    TRUST_PROXY: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    /**
     * Secreto para firmar las sesiones (JWT). En desarrollo hay uno por defecto para que
     * la demo arranque sin configurar nada; en producción es obligatorio cambiarlo.
     */
    JWT_SECRET: z.string().min(32).default(DEV_JWT_SECRET),
    /**
     * Contraseñas de los usuarios de la demo que crea el seed. Fuera de producción tienen
     * un valor por defecto (ver .env.example); en producción, si faltan, no se crean.
     */
    DEMO_ADMIN_PASSWORD: z.string().min(8).optional(),
    DEMO_KITCHEN_PASSWORD: z.string().min(8).optional(),
    /** Carga los datos de la demo si la base está vacía. */
    SEED_ON_START: z
      .enum(['true', 'false'])
      .default('true')
      .transform((v) => v === 'true'),
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.JWT_SECRET !== DEV_JWT_SECRET, {
    message: 'En producción hay que definir JWT_SECRET con un valor propio',
    path: ['JWT_SECRET'],
  });

export type Env = z.infer<typeof envSchema>;

let current: Env | undefined;

/** Configuración ya cargada (en los tests se usan los valores por defecto). */
export function getEnv(): Env {
  current ??= loadEnv();
  return current;
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Configuración inválida:\n${details.join('\n')}`);
  }
  const env = result.data;
  if (env.NODE_ENV !== 'production') {
    env.DEMO_ADMIN_PASSWORD ??= DEV_DEMO_PASSWORDS.admin;
    env.DEMO_KITCHEN_PASSWORD ??= DEV_DEMO_PASSWORDS.kitchen;
  }
  current = env;
  return env;
}
