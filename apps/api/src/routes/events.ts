import type { PublicOrderEvent } from '@comanda/shared';
import { Router } from 'express';
import { openSse } from '../middleware/sse.js';
import { orderEvents } from '../services/events.js';

export const eventsRouter = Router();

/**
 * Stream público para la pantalla de retiro y el seguimiento del cliente.
 * Solo manda número y estado: nada del contenido del pedido.
 */
eventsRouter.get('/public', (req, res) => {
  let unsubscribe = () => {};
  const send = openSse(req, res, () => unsubscribe());

  unsubscribe = orderEvents.subscribe(({ type, order }) => {
    const event: PublicOrderEvent = {
      type,
      id: order.id,
      number: order.number,
      status: order.status,
    };
    send(type, event);
  });
});
