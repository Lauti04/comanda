import type { Request, Response } from 'express';

const HEARTBEAT_MS = 25_000;

/**
 * Abre una conexión Server-Sent Events. Devuelve una función para mandar eventos.
 *
 * SSE es una respuesta HTTP que no se cierra: el servidor va escribiendo líneas
 * "event: …\ndata: …\n\n" y el navegador las recibe con EventSource, que además
 * se reconecta solo si se corta la conexión.
 */
export function openSse(req: Request, res: Response, onClose: () => void) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    // Le dice a nginx que no guarde los eventos en un buffer: tienen que llegar al instante.
    'X-Accel-Buffering': 'no',
  });
  // Reintento sugerido al navegador si se corta, y un primer mensaje para abrir el stream.
  res.write('retry: 3000\n: connected\n\n');

  // Comentario periódico: evita que proxies y balanceadores cierren la conexión por inactividad.
  const heartbeat = setInterval(() => res.write(': ping\n\n'), HEARTBEAT_MS);

  req.on('close', () => {
    clearInterval(heartbeat);
    onClose();
  });

  return (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
}
