import type { CreateUserInput, SessionUser, UpdateUserInput, UserRole } from '@comanda/shared';
import { HttpError, isDuplicateKeyError, notFound } from '../errors.js';
import { User } from '../models/index.js';
import { hashPassword } from './auth.js';

const userNotFound = () => notFound('USER_NOT_FOUND', 'El usuario no existe');

const toUser = (user: { _id: unknown; email: string; role: UserRole }): SessionUser => ({
  id: String(user._id),
  email: user.email,
  role: user.role,
});

export async function listUsers(): Promise<SessionUser[]> {
  return (await User.find().sort({ role: 1, email: 1 }).lean()).map(toUser);
}

export async function createUser(input: CreateUserInput): Promise<SessionUser> {
  const { email, role, password } = input;
  try {
    return toUser(await User.create({ email, role, passwordHash: await hashPassword(password) }));
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new HttpError(409, 'EMAIL_TAKEN', 'Ya hay un usuario con ese email');
    }
    throw error;
  }
}

/**
 * Nadie puede sacarse a sí mismo el rol de admin ni borrarse: así siempre queda al menos
 * una persona que puede entrar al panel.
 */
export async function updateUser(id: string, input: UpdateUserInput, actor: SessionUser) {
  if (id === actor.id && input.role !== actor.role) {
    throw new HttpError(409, 'OWN_USER', 'No podés cambiar tu propio rol');
  }
  const user = await User.findById(id);
  if (!user) throw userNotFound();
  // Cerrar las sesiones abiertas: con la contraseña vieja o el rol viejo ya no se entra.
  if (input.password || input.role !== user.role) user.sessionVersion += 1;
  user.role = input.role;
  if (input.password) user.passwordHash = await hashPassword(input.password);
  await user.save();
  return { user: toUser(user), sessionVersion: user.sessionVersion };
}

export async function deleteUser(id: string, actor: SessionUser): Promise<void> {
  if (id === actor.id) throw new HttpError(409, 'OWN_USER', 'No podés borrar tu propio usuario');
  if (!(await User.findByIdAndDelete(id))) throw userNotFound();
}
