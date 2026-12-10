import type { LocalizedText } from './i18n.js';
import type { OrderItemInput } from './schemas/order.js';

/**
 * Lo mínimo que necesita el cálculo de precio sobre un producto.
 * El front lo obtiene de la carta y el back de Mongo: la regla es la misma en los dos lados.
 */
export interface PricingProduct {
  id: string;
  name: LocalizedText;
  priceCents: number;
  available: boolean;
  optionGroups: {
    id: string;
    name: LocalizedText;
    minSelect: number;
    maxSelect: number;
    options: { id: string; name: LocalizedText; priceDeltaCents: number; available: boolean }[];
  }[];
}

/** Copia de lo elegido, tal como queda guardada en el pedido. */
export interface PricedSelection {
  groupId: string;
  groupName: LocalizedText;
  optionId: string;
  optionName: LocalizedText;
  priceDeltaCents: number;
}

export interface PricedLine {
  productId: string;
  name: LocalizedText;
  quantity: number;
  /** Precio base más todas las opciones elegidas, por unidad. */
  unitPriceCents: number;
  selections: PricedSelection[];
  lineTotalCents: number;
}

export type PricingErrorCode =
  | 'PRODUCT_UNAVAILABLE'
  | 'UNKNOWN_GROUP'
  | 'DUPLICATE_GROUP'
  | 'UNKNOWN_OPTION'
  | 'DUPLICATE_OPTION'
  | 'OPTION_UNAVAILABLE'
  | 'TOO_FEW_OPTIONS'
  | 'TOO_MANY_OPTIONS';

export interface PricingError {
  code: PricingErrorCode;
  productId: string;
  groupId?: string;
  optionId?: string;
}

export type PricingResult = { ok: true; line: PricedLine } | { ok: false; error: PricingError };

/**
 * Valida las opciones elegidas contra las reglas del producto y calcula el precio de la línea.
 *
 * Devuelve un resultado en lugar de lanzar una excepción: el front lo usa para habilitar
 * el botón "Agregar" y el back para rechazar el pedido con un error claro.
 */
export function priceOrderItem(
  product: PricingProduct,
  item: Pick<OrderItemInput, 'quantity' | 'selections'>,
): PricingResult {
  const fail = (error: Omit<PricingError, 'productId'>): PricingResult => ({
    ok: false,
    error: { productId: product.id, ...error },
  });

  if (!product.available) return fail({ code: 'PRODUCT_UNAVAILABLE' });

  const chosenByGroup = new Map<string, string[]>();
  for (const selection of item.selections) {
    if (!product.optionGroups.some((g) => g.id === selection.groupId)) {
      return fail({ code: 'UNKNOWN_GROUP', groupId: selection.groupId });
    }
    if (chosenByGroup.has(selection.groupId)) {
      return fail({ code: 'DUPLICATE_GROUP', groupId: selection.groupId });
    }
    chosenByGroup.set(selection.groupId, selection.optionIds);
  }

  const selections: PricedSelection[] = [];

  // Se recorren los grupos del producto (no los que mandó el cliente) para detectar
  // también los grupos obligatorios que quedaron sin elegir.
  for (const group of product.optionGroups) {
    const chosen = chosenByGroup.get(group.id) ?? [];

    if (new Set(chosen).size !== chosen.length) {
      return fail({ code: 'DUPLICATE_OPTION', groupId: group.id });
    }
    if (chosen.length < group.minSelect)
      return fail({ code: 'TOO_FEW_OPTIONS', groupId: group.id });
    if (chosen.length > group.maxSelect)
      return fail({ code: 'TOO_MANY_OPTIONS', groupId: group.id });

    for (const optionId of chosen) {
      if (!group.options.some((o) => o.id === optionId)) {
        return fail({ code: 'UNKNOWN_OPTION', groupId: group.id, optionId });
      }
    }

    // El orden guardado es el de la carta, no el del clic: el ticket de cocina siempre se lee igual.
    for (const option of group.options) {
      if (!chosen.includes(option.id)) continue;
      if (!option.available) {
        return fail({ code: 'OPTION_UNAVAILABLE', groupId: group.id, optionId: option.id });
      }
      selections.push({
        groupId: group.id,
        groupName: group.name,
        optionId: option.id,
        optionName: option.name,
        priceDeltaCents: option.priceDeltaCents,
      });
    }
  }

  const unitPriceCents =
    product.priceCents + selections.reduce((sum, s) => sum + s.priceDeltaCents, 0);

  return {
    ok: true,
    line: {
      productId: product.id,
      name: product.name,
      quantity: item.quantity,
      unitPriceCents,
      selections,
      lineTotalCents: unitPriceCents * item.quantity,
    },
  };
}

export function calculateOrderTotal(lines: Pick<PricedLine, 'lineTotalCents'>[]): number {
  return lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
}
