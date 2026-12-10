import { model, Schema } from 'mongoose';

/** Contadores atómicos, por ejemplo { _id: "orders-2026-12-10", seq: 42 }. */
const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false },
);

export const Counter = model('Counter', counterSchema);

/**
 * Devuelve el siguiente número de la secuencia. $inc es atómico en Mongo:
 * aunque lleguen dos pedidos en el mismo milisegundo, cada uno recibe un número distinto.
 */
export async function nextSequence(key: string): Promise<number> {
  const counter = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', lean: true },
  );
  return counter!.seq;
}
