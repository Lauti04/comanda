import { randomBytes } from 'node:crypto';
import { z } from 'zod';

/**
 * Variables de entorno validadas al arrancar. Si falta algo o tiene un formato raro,
 * la API no arranca y dice exactamente qué está mal, en vez de fallar más tarde.
 */
const DEV_JWT_SECRET = 'solo-para-desarrollo-cambiar-en-produccion';
/** Mismos valores que .env.example: son de la demo, no secretos. */
const DEV_DEMO_PASSWORDS = { admin: 'demo-admin-1234', kitchen: 'demo-cocina-1234' };

/** Docker Compose pasa las variables sin definir como texto vacío: se tratan como ausentes. */
const emptyAsMissing = (value: unknown) => (value === '' ? undefined : value);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z.string().startsWith('mongodb').default('mongodb://localhost:27018/comanda'),
  /**
   * Cuántos proxies hay delante de la API (0 = ninguno). Con ese dato se sabe la IP real de
   * cada cliente, que es lo que cuentan los límites de intentos.
   */
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  /**
   * Secreto para firmar las sesiones (JWT). Si falta, en desarrollo se usa uno fijo y en
   * producción uno aleatorio por arranque: anda sin configurar nada y nunca es adivinable,
   * a cambio de que el personal tenga que volver a entrar después de cada reinicio.
   */
  JWT_SECRET: z.preprocess(emptyAsMissing, z.string().min(32).optional()),
  /** La cookie de sesión solo viaja por HTTPS. Por defecto, activado en producción. */
  COOKIE_SECURE: z.preprocess(
    emptyAsMissing,
    z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
  ),
  /**
   * Contraseñas de los usuarios de la demo que crea el seed. Fuera de producción tienen
   * un valor por defecto (ver .env.example); en producción, si faltan, no se crean.
   */
  DEMO_ADMIN_PASSWORD: z.preprocess(emptyAsMissing, z.string().min(8).optional()),
  DEMO_KITCHEN_PASSWORD: z.preprocess(emptyAsMissing, z.string().min(8).optional()),
  /**
   * Demo pública: se entra sin contraseña y los datos se BORRAN y se vuelven a cargar al
   * arrancar y cada hora. Nunca activarlo en un local de verdad.
   */
  DEMO_MODE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  /** Carpeta de la web compilada, para servir todo desde la API (imagen `app`). */
  WEB_DIST: z.preprocess(emptyAsMissing, z.string().optional()),
  /** Carga los datos de la demo si la base está vacía. */
  SEED_ON_START: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

export type Env = z.infer<typeof envSchema> & { JWT_SECRET: string; COOKIE_SECURE: boolean };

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
  const production = result.data.NODE_ENV === 'production';
  if (production && result.data.JWT_SECRET === DEV_JWT_SECRET) {
    throw new Error('Configuración inválida:\n  - JWT_SECRET: no uses el valor de desarrollo');
  }
  if (production && !result.data.JWT_SECRET) {
    console.warn('JWT_SECRET sin definir: las sesiones se cierran cada vez que reinicia la API');
  }

  const env: Env = {
    ...result.data,
    JWT_SECRET:
      result.data.JWT_SECRET ??
      (production ? randomBytes(48).toString('base64url') : DEV_JWT_SECRET),
    COOKIE_SECURE: result.data.COOKIE_SECURE ?? production,
  };
  if (!production) {
    env.DEMO_ADMIN_PASSWORD ??= DEV_DEMO_PASSWORDS.admin;
    env.DEMO_KITCHEN_PASSWORD ??= DEV_DEMO_PASSWORDS.kitchen;
  }
  current = env;
  return env;
}
