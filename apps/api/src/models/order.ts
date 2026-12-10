import { type InferSchemaType, model, Schema } from 'mongoose';
import { ORDER_CHANNELS, ORDER_STATUSES, SERVICE_TYPES } from '@comanda/shared';
import { localizedTextSchema } from './localized-text.js';

// Cada línea guarda una copia del nombre, el precio y las opciones en el momento del pedido.
// Si mañana cambia la carta, el historial sigue mostrando lo que se pidió y lo que se cobró.
const selectionSchema = new Schema(
  {
    groupId: { type: Schema.Types.ObjectId, required: true },
    groupName: { type: localizedTextSchema, required: true },
    optionId: { type: Schema.Types.ObjectId, required: true },
    optionName: { type: localizedTextSchema, required: true },
    priceDeltaCents: { type: Number, required: true },
  },
  { _id: false },
);

const orderLineSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: localizedTextSchema, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPriceCents: { type: Number, required: true, min: 0 },
    selections: { type: [selectionSchema], default: [] },
    lineTotalCents: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    number: { type: Number, required: true },
    /** Día del local (en su zona horaria) al que pertenece el número: "2026-12-10". */
    businessDate: { type: String, required: true },
    channel: { type: String, enum: ORDER_CHANNELS, required: true },
    serviceType: { type: String, enum: SERVICE_TYPES, required: true },
    tableNumber: Number,
    items: { type: [orderLineSchema], required: true },
    totalCents: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ORDER_STATUSES, default: 'received' },
    statusHistory: {
      type: [
        new Schema(
          { status: { type: String, enum: ORDER_STATUSES, required: true }, at: Date },
          { _id: false },
        ),
      ],
      default: [],
    },
    /** Secreto para seguir el pedido sin login. Nunca se devuelve en listados. */
    trackingToken: { type: String, required: true, select: false },
    /**
     * Clave que manda el cliente para que reintentar el mismo envío (doble toque, red lenta)
     * no cree dos pedidos. Es opcional; el índice único solo aplica cuando existe.
     */
    idempotencyKey: { type: String, select: false },
  },
  { timestamps: true },
);

// Dos pedidos del mismo día nunca pueden tener el mismo número.
orderSchema.index({ businessDate: 1, number: 1 }, { unique: true });
orderSchema.index(
  { idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
);
// Para la cocina: pedidos activos por orden de llegada.
orderSchema.index({ status: 1, createdAt: 1 });

export type OrderDoc = InferSchemaType<typeof orderSchema>;
export const Order = model('Order', orderSchema);
