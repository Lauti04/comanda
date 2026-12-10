import { z } from 'zod';
import { LIMITS, ORDER_CHANNELS, SERVICE_TYPES } from '../constants.js';
import { ORDER_STATUSES } from '../order-status.js';
import { objectIdSchema } from './common.js';

/** Opciones elegidas dentro de un grupo, por ejemplo "Salsas" → [ajo, picante]. */
export const selectionInputSchema = z.object({
  groupId: objectIdSchema,
  optionIds: z.array(objectIdSchema).min(1).max(LIMITS.maxOptionsPerGroup),
});
export type SelectionInput = z.infer<typeof selectionInputSchema>;

/**
 * Una línea del pedido tal como la manda el cliente.
 * Fijate que no hay precio: el servidor lo calcula a partir de la carta.
 */
export const orderItemInputSchema = z.object({
  productId: objectIdSchema,
  quantity: z.int().min(1).max(LIMITS.maxQuantityPerItem),
  selections: z.array(selectionInputSchema).default([]),
});
export type OrderItemInput = z.infer<typeof orderItemInputSchema>;

export const tableCodeSchema = z.string().regex(/^[A-Za-z0-9_-]{6,32}$/, 'Código de mesa inválido');

export const createOrderSchema = z
  .object({
    channel: z.enum(ORDER_CHANNELS),
    serviceType: z.enum(SERVICE_TYPES),
    tableCode: tableCodeSchema.optional(),
    items: z.array(orderItemInputSchema).min(1).max(LIMITS.maxItemsPerOrder),
  })
  .superRefine((order, ctx) => {
    if (order.channel === 'qr') {
      if (!order.tableCode) {
        ctx.addIssue({ code: 'custom', path: ['tableCode'], message: 'Falta la mesa' });
      }
      if (order.serviceType !== 'dine_in') {
        ctx.addIssue({
          code: 'custom',
          path: ['serviceType'],
          message: 'Un pedido desde la mesa siempre es para comer aquí',
        });
      }
    }
    if (order.channel === 'kiosk' && order.tableCode) {
      ctx.addIssue({
        code: 'custom',
        path: ['tableCode'],
        message: 'Los pedidos del tótem no van asociados a una mesa',
      });
    }
  });
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const orderStatusUpdateSchema = z.object({ status: z.enum(ORDER_STATUSES) });
export type OrderStatusUpdate = z.infer<typeof orderStatusUpdateSchema>;
