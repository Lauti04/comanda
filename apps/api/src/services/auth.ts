import type { SessionUser, UserRole } from '@comanda/shared';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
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

/** Devuelve el usuario si email y contraseña coinciden, o null. */
export async function verifyCredentials(
  email: string,
  password: string,
): Promise<SessionUser | null> {
  const user = await User.findOne({ email }).select('+passwordHash').lean();
  const valid = await bcrypt.compare(password, user?.passwordHash ?? getDummyHash());
  if (!user || !valid) return null;
  return { id: String(user._id), email: user.email, role: user.role };
}

interface SessionClaims {
  sub: string;
  email: string;
  role: UserRole;
}

export function signSession(user: SessionUser): string {
  const claims: SessionClaims = { sub: user.id, email: user.email, role: user.role };
  return jwt.sign(claims, getEnv().JWT_SECRET, {
    expiresIn: SESSION_TTL_SECONDS,
    algorithm: 'HS256',
  });
}

/** Valida la firma y la fecha de vencimiento. Devuelve null si el token no sirve. */
export function verifySession(token: string): SessionUser | null {
  try {
    const claims = jwt.verify(token, getEnv().JWT_SECRET, {
      algorithms: ['HS256'],
    }) as SessionClaims;
    return { id: claims.sub, email: claims.email, role: claims.role };
  } catch {
    return null;
  }
}
