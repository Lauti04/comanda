import {
  priceOrderItem,
  type MenuProduct,
  type PricedLine,
  type PricingErrorCode,
} from '@comanda/shared';
import type { CartLine } from './cart-store';

export type CartItemState =
  | { line: CartLine; ok: true; priced: PricedLine; product: MenuProduct }
  | {
      line: CartLine;
      ok: false;
      reason: PricingErrorCode | 'PRODUCT_NOT_FOUND';
      product?: MenuProduct;
    };

export interface CartSummary {
  items: CartItemState[];
  /** Unidades válidas (lo que se muestra en el botón "Ver pedido · 3"). */
  count: number;
  totalCents: number;
  /** Hay líneas que ya no se pueden pedir (producto agotado o quitado de la carta). */
  hasInvalid: boolean;
}

/**
 * Calcula el carrito contra la carta actual con la misma función que usa el servidor.
 * Si un producto se agotó mientras el cliente miraba, su línea queda marcada y no suma.
 */
export function summarizeCart(lines: CartLine[], products: Map<string, MenuProduct>): CartSummary {
  const items = lines.map((line): CartItemState => {
    const product = products.get(line.productId);
    if (!product) return { line, ok: false, reason: 'PRODUCT_NOT_FOUND' };
    const result = priceOrderItem(product, line);
    return result.ok
      ? { line, ok: true, priced: result.line, product }
      : { line, ok: false, reason: result.error.code, product };
  });

  const valid = items.filter((i) => i.ok);
  return {
    items,
    count: valid.reduce((sum, i) => sum + i.priced.quantity, 0),
    totalCents: valid.reduce((sum, i) => sum + i.priced.lineTotalCents, 0),
    hasInvalid: valid.length !== items.length,
  };
}
