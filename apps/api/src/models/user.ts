import { type InferSchemaType, model, Schema } from 'mongoose';
import { USER_ROLES } from '@comanda/shared';

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    /** Hash bcrypt. La contraseña en texto plano nunca se guarda ni se devuelve. */
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, required: true },
    /** Se incrementa al cambiar la contraseña o el rol, y cierra las sesiones anteriores. */
    sessionVersion: { type: Number, default: 0, required: true },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User = model('User', userSchema);
