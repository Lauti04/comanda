import { randomBytes, timingSafeEqual } from 'node:crypto';
import {
  summarizeDay,
  type AdminOrdersResponse,
  canTransition,
  calculateOrderTotal,
  type BoardResponse,
  type CreateOrderInput,
  type CreateOrderResponse,
  type OrderDto,
  type OrderStatus,
  type PricedLine,
  priceOrderItem,
} from '@comanda/shared';
import type { Types } from 'mongoose';
import { HttpError, isDuplicateKeyError, notFound } from '../errors.js';
import { Category, nextSequence, Order, Product, Table } from '../models/index.js';
import { businessDate } from './business-date.js';
import { orderEvents } from './events.js';
import { toMenuProduct } from './menu.js';
import { cleanText } from './serialize.js';
import { getSettings } from './settings.js';

type LeanOrder = NonNullable<Awaited<ReturnType<typeof findOrder>>>;
const findOrder = (id: string | Types.ObjectId) => Order.findById(id).lean();

export function toOrderDto(o: LeanOrder): OrderDto {
  return {
    id: String(o._id),
    number: o.number,
    businessDate: o.businessDate,
    channel: o.channel,
    serviceType: o.serviceType,
    tableNumber: o.tableNumber ?? undefined,
    items: o.items.map((item) => ({
      productId: String(item.productId),
      name: cleanText(item.name),
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      selections: item.selections.map((s) => ({
        groupName: cleanText(s.groupName),
        optionName: cleanText(s.optionName),
        priceDeltaCents: s.priceDeltaCents,
      })),
      lineTotalCents: item.lineTotalCents,
    })),
    totalCents: o.totalCents,
    status: o.status,
    statusHistory: o.statusHistory.map((h) => ({
      status: h.status,
      at: (h.at ?? o.createdAt).toISOString(),
    })),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}

/**
 * Crea un pedido. El cliente solo manda qué quiere; el servidor:
 * 1. comprueba que el local acepta pedidos y la mesa existe,
 * 2. busca cada producto en la carta y recalcula el precio con las reglas compartidas,
 * 3. asigna el número de retiro del día y avisa a cocina.
 */
export async function createOrder(
  input: CreateOrderInput,
  { idempotencyKey }: { idempotencyKey?: string } = {},
): Promise<{ response: CreateOrderResponse; created: boolean }> {
  if (idempotencyKey) {
    const previous = await findByIdempotencyKey(idempotencyKey);
    if (previous) return { response: previous, created: false };
  }

  const settings = await getSettings();

  if (!settings.acceptingOrders) {
    throw new HttpError(409, 'ORDERS_CLOSED', 'El local no está aceptando pedidos ahora');
  }
  if (!settings.serviceTypes.includes(input.serviceType)) {
    throw new HttpError(400, 'SERVICE_TYPE_DISABLED', 'Este tipo de servicio no está disponible');
  }

  let tableNumber: number | undefined;
  if (input.tableCode) {
    const table = await Table.findOne({ code: input.tableCode, active: true }).lean();
    if (!table) throw notFound('TABLE_NOT_FOUND', 'La mesa no existe o no está activa');
    tableNumber = table.number;
  }

  const lines = await priceItems(input.items);

  const date = businessDate(settings.timezone ?? 'Europe/Madrid');
  const number = await nextSequence(`orders-${date}`);
  const trackingToken = randomBytes(16).toString('base64url');
  const now = new Date();

  let created;
  try {
    created = await Order.create({
      number,
      businessDate: date,
      channel: input.channel,
      serviceType: input.serviceType,
      tableNumber,
      items: lines,
      totalCents: calculateOrderTotal(lines),
      status: 'received',
      statusHistory: [{ status: 'received', at: now }],
      trackingToken,
      idempotencyKey,
    });
  } catch (error) {
    // Dos envíos con la misma clave llegaron a la vez: gana el primero y el otro recibe ese pedido.
    if (idempotencyKey && isDuplicateKeyError(error)) {
      const previous = await findByIdempotencyKey(idempotencyKey);
      if (previous) return { response: previous, created: false };
    }
    throw error;
  }

  const order = toOrderDto(created.toObject());
  orderEvents.emit({ type: 'order.created', order });
  return { response: { order, trackingToken }, created: true };
}

async function findByIdempotencyKey(key: string): Promise<CreateOrderResponse | null> {
  const order = await Order.findOne({ idempotencyKey: key }).select('+trackingToken').lean();
  return order ? { order: toOrderDto(order), trackingToken: order.trackingToken } : null;
}

async function priceItems(items: CreateOrderInput['items']): Promise<PricedLine[]> {
  const productIds = [...new Set(items.map((i) => i.productId))];
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  // Un producto de una categoría desactivada no se puede pedir aunque alguien tenga su id.
  const activeCategoryIds = new Set(
    (
      await Category.find({ _id: { $in: products.map((p) => p.categoryId) }, active: true })
        .select('_id')
        .lean()
    ).map((c) => String(c._id)),
  );
  const byId = new Map(
    products
      .filter((p) => activeCategoryIds.has(String(p.categoryId)))
      .map((p) => [String(p._id), toMenuProduct(p)]),
  );

  return items.map((item, itemIndex) => {
    const product = byId.get(item.productId);
    if (!product) {
      throw new HttpError(422, 'INVALID_ITEM', 'Un producto del pedido ya no está en la carta', {
        itemIndex,
        reason: 'PRODUCT_NOT_FOUND',
        productId: item.productId,
      });
    }
    const result = priceOrderItem(product, item);
    if (!result.ok) {
      throw new HttpError(422, 'INVALID_ITEM', 'Hay un problema con un producto del pedido', {
        itemIndex,
        reason: result.error.code,
        ...result.error,
      });
    }
    return result.line;
  });
}

/** Seguimiento sin login: hace falta el token que se devolvió al crear el pedido. */
export async function getTrackedOrder(id: string, token: string | undefined): Promise<OrderDto> {
  const order = await Order.findById(id).select('+trackingToken').lean();
  // Mismo error si no existe o si el token no coincide: no se revela qué pedidos existen.
  if (!order || !token || !safeEqual(order.trackingToken, token)) {
    throw notFound('ORDER_NOT_FOUND', 'Pedido no encontrado');
  }
  return toOrderDto(order);
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

/**
 * Cambia el estado si la transición está permitida. La actualización solo se aplica si el
 * estado sigue siendo el que se leyó: si dos personas tocan el mismo ticket a la vez,
 * la segunda recibe un 409 en lugar de pisar a la primera.
 */
export async function updateOrderStatus(id: string, status: OrderStatus): Promise<OrderDto> {
  const current = await findOrder(id);
  if (!current) throw notFound('ORDER_NOT_FOUND', 'Pedido no encontrado');

  if (!canTransition(current.status, status)) {
    throw new HttpError(
      409,
      'INVALID_TRANSITION',
      `No se puede pasar de "${current.status}" a "${status}"`,
    );
  }

  const updated = await Order.findOneAndUpdate(
    { _id: id, status: current.status },
    { $set: { status }, $push: { statusHistory: { status, at: new Date() } } },
    { returnDocument: 'after', lean: true },
  );
  if (!updated) {
    throw new HttpError(409, 'ORDER_CHANGED', 'El pedido cambió mientras tanto; recargá');
  }

  const order = toOrderDto(updated);
  orderEvents.emit({ type: 'order.updated', order });
  return order;
}

/** Ventana para la pantalla de retiro: evita que un pedido olvidado quede ahí para siempre. */
const BOARD_WINDOW_MS = 12 * 60 * 60 * 1000;

export async function getBoard(now: Date = new Date()): Promise<BoardResponse> {
  const orders = await Order.find({
    status: { $in: ['received', 'preparing', 'ready'] },
    createdAt: { $gte: new Date(now.getTime() - BOARD_WINDOW_MS) },
  })
    .sort({ createdAt: 1 })
    .select('number status')
    .lean();

  return {
    preparing: orders.filter((o) => o.status !== 'ready').map((o) => o.number),
    ready: orders.filter((o) => o.status === 'ready').map((o) => o.number),
  };
}

/** Pedidos en curso para la cocina, del más antiguo al más nuevo. */
export async function getActiveOrders(now: Date = new Date()): Promise<OrderDto[]> {
  const orders = await Order.find({
    status: { $in: ['received', 'preparing', 'ready'] },
    createdAt: { $gte: new Date(now.getTime() - BOARD_WINDOW_MS) },
  })
    .sort({ createdAt: 1 })
    .lean();
  return orders.map(toOrderDto);
}

/** Pedidos de un día del local (hoy, si no se indica fecha), con el resumen de ventas. */
export async function getOrdersByDate(date?: string): Promise<AdminOrdersResponse> {
  const settings = await getSettings();
  const day = date ?? businessDate(settings.timezone ?? 'Europe/Madrid');
  const orders = (await Order.find({ businessDate: day }).sort({ number: -1 }).lean()).map(
    toOrderDto,
  );
  return { date: day, orders, stats: summarizeDay(orders) };
}
