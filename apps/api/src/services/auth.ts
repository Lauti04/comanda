import type { SessionUser, UserRole } from '@comanda/shared';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { isValidObjectId } from 'mongoose';
import { getEnv } from '../config/env.js';
import { User } from '../models/index.js';

export const SESSION_COOKIE = 'comanda_session';
export const SESSION_TTL_SECONDS = 12 * 60 * 60; // un turno largo

// En los tests se usa un costo bajo para que no tarden; el hash sigue siendo bcrypt real.
const bcryptRounds = () => (getEnv().NODE_ENV === 'test' ? 4 : 12);

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, bcryptRounds());
}

// Hash de una contraseña cualquiera: se compara contra él cuando el email no existe,
// así la respuesta tarda lo mismo y no revela qué emails están registrados.
let dummyHash: string | undefined;
const getDummyHash = () =>
  (dummyHash ??= bcrypt.hashSync('contraseña-inexistente', bcryptRounds()));

export interface Session {
  user: SessionUser;
  sessionVersion: number;
}

const toSession = (user: {
  _id: unknown;
  email: string;
  role: UserRole;
  sessionVersion?: number;
}): Session => ({
  user: { id: String(user._id), email: user.email, role: user.role },
  sessionVersion: user.sessionVersion ?? 0,
});

/** Devuelve la sesión si email y contraseña coinciden, o null. */
export async function verifyCredentials(email: string, password: string): Promise<Session | null> {
  const user = await User.findOne({ email }).select('+passwordHash').lean();
  const valid = await bcrypt.compare(password, user?.passwordHash ?? getDummyHash());
  if (!user || !valid) return null;
  return toSession(user);
}

/** Sesión para entrar a la demo con un toque, sin contraseña. Solo se usa en DEMO_MODE. */
export async function getSessionByEmail(email: string): Promise<Session | null> {
  const user = await User.findOne({ email }).lean();
  return user && toSession(user);
}

interface SessionClaims {
  sub: string;
  /** Versión de la sesión del usuario cuando entró. */
  v: number;
}

export function signSession({ user, sessionVersion }: Session): string {
  const claims: SessionClaims = { sub: user.id, v: sessionVersion };
  return jwt.sign(claims, getEnv().JWT_SECRET, {
    expiresIn: SESSION_TTL_SECONDS,
    algorithm: 'HS256',
  });
}

/**
 * Valida la firma y el vencimiento, y después consulta al usuario: si lo borraron o le
 * cambiaron la contraseña o el rol, la sesión deja de servir en el momento y no a las 12 horas.
 */
export async function verifySession(token: string): Promise<SessionUser | null> {
  let claims: SessionClaims;
  try {
    claims = jwt.verify(token, getEnv().JWT_SECRET, { algorithms: ['HS256'] }) as SessionClaims;
  } catch {
    return null;
  }
  if (!isValidObjectId(claims.sub)) return null;
  const user = await User.findById(claims.sub).lean();
  if (!user) return null;
  const session = toSession(user);
  return session.sessionVersion === claims.v ? session.user : null;
}
