/**
 * Error con código HTTP y un código estable que el front puede traducir.
 * Todas las respuestas de error tienen la forma { error: { code, message, details? } }.
 */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export const notFound = (code: string, message: string) => new HttpError(404, code, message);
export const badRequest = (code: string, message: string, details?: unknown) =>
  new HttpError(400, code, message, details);

/** Error de índice único de MongoDB. */
export const isDuplicateKeyError = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
