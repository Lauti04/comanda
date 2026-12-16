import type { SessionUser, UserRole } from '@comanda/shared';
import type { RequestHandler, Response } from 'express';
import { HttpError } from '../errors.js';
import { SESSION_COOKIE, verifySession } from '../services/auth.js';

/**
 * Exige una sesión válida y, opcionalmente, uno de los roles indicados.
 * 401 si no hay sesión (hay que iniciarla); 403 si la hay pero el rol no alcanza.
 */
export function requireAuth(...roles: UserRole[]): RequestHandler {
  return async (req, res, next) => {
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    const user = typeof token === 'string' ? await verifySession(token) : null;
    if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Iniciá sesión para continuar');
    if (roles.length > 0 && !roles.includes(user.role)) {
      throw new HttpError(403, 'FORBIDDEN', 'No tenés permiso para esta acción');
    }
    res.locals.user = user;
    next();
  };
}

/** Usuario de la request actual (solo después de requireAuth). */
export function currentUser(res: Response): SessionUser {
  return res.locals.user as SessionUser;
}
