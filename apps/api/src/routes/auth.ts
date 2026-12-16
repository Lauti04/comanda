import { demoLoginSchema, loginSchema, type SessionUser } from '@comanda/shared';
import { type CookieOptions, type Response, Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { getEnv } from '../config/env.js';
import { HttpError } from '../errors.js';
import { currentUser, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { DEMO_USERS } from '../seed/demo-data.js';
import {
  getSessionByEmail,
  type Session,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  signSession,
  verifyCredentials,
} from '../services/auth.js';

/**
 * Cookie de sesión:
 * - httpOnly: el JavaScript de la página no puede leerla (protege ante XSS).
 * - sameSite strict: el navegador no la manda desde otros sitios (protege ante CSRF).
 * - secure en producción: solo viaja por HTTPS (ver COOKIE_SECURE).
 */
const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: getEnv().COOKIE_SECURE,
  path: '/',
});

/** Guarda la sesión en la cookie. */
export function startSession(res: Response, session: Session): void {
  res.cookie(SESSION_COOKIE, signSession(session), {
    ...cookieOptions(),
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
}

export function createAuthRouter(options: { maxLoginAttempts: number }) {
  const router = Router();

  // Frena el adivinar contraseñas: pocos intentos por IP cada 15 minutos.
  const loginLimiter = rateLimit({
    windowMs: 15 * 60_000,
    limit: options.maxLoginAttempts,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    handler: (_req, _res, next) =>
      next(new HttpError(429, 'TOO_MANY_REQUESTS', 'Demasiados intentos; probá en unos minutos')),
  });

  router.post('/login', loginLimiter, validateBody(loginSchema), async (req, res) => {
    const session = await verifyCredentials(req.body.email, req.body.password);
    // Mismo mensaje para email inexistente o contraseña incorrecta: no se revela cuál falló.
    if (!session) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email o contraseña incorrectos');

    startSession(res, session);
    res.json({ user: session.user } satisfies { user: SessionUser });
  });

  // Entrada con un toque a la demo pública. Fuera de DEMO_MODE la ruta no existe.
  router.post('/demo', validateBody(demoLoginSchema), async (req, res, next) => {
    if (!getEnv().DEMO_MODE) return next();
    const demoUser = DEMO_USERS.find((user) => user.role === req.body.role);
    const session = demoUser && (await getSessionByEmail(demoUser.email));
    if (!session) throw new HttpError(503, 'DEMO_NOT_READY', 'La demo se está preparando');
    startSession(res, session);
    res.json({ user: session.user } satisfies { user: SessionUser });
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE, cookieOptions());
    res.status(204).end();
  });

  router.get('/me', requireAuth(), (_req, res) => {
    res.json({ user: currentUser(res) } satisfies { user: SessionUser });
  });

  return router;
}
