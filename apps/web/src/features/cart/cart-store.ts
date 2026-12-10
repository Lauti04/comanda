import { LIMITS, type SelectionInput } from '@comanda/shared';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Una línea del carrito guarda solo la intención del cliente: qué producto, cuántos y qué
 * opciones. Los precios se calculan siempre contra la carta actual (ver cart-summary.ts),
 * igual que hace el servidor: el carrito nunca "recuerda" un precio viejo.
 */
export interface CartLine {
  key: string;
  productId: string;
  quantity: number;
  selections: SelectionInput[];
}

interface CartState {
  /** A qué contexto pertenece el carrito (por ejemplo, "table:demo-mesa-01" o "kiosk"). */
  scope: string | null;
  lines: CartLine[];
  /** Si el contexto cambia (otra mesa, el tótem), el carrito empieza vacío. */
  setScope: (scope: string) => void;
  add: (line: Omit<CartLine, 'key'>) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

/** Misma combinación de producto y opciones → misma clave, sin importar el orden de los clics. */
export function lineKey(productId: string, selections: SelectionInput[]): string {
  const normalized = selections
    .filter((s) => s.optionIds.length > 0)
    .map((s) => `${s.groupId}:${[...s.optionIds].sort().join(',')}`)
    .sort()
    .join(';');
  return `${productId}|${normalized}`;
}

const clamp = (n: number) => Math.min(LIMITS.maxQuantityPerItem, Math.max(0, n));

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      scope: null,
      lines: [],
      setScope: (scope) => set((state) => (state.scope === scope ? state : { scope, lines: [] })),
      add: ({ productId, quantity, selections }) =>
        set((state) => {
          const key = lineKey(productId, selections);
          const existing = state.lines.find((l) => l.key === key);
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l.key === key ? { ...l, quantity: clamp(l.quantity + quantity) } : l,
              ),
            };
          }
          if (state.lines.length >= LIMITS.maxItemsPerOrder) return state;
          return {
            lines: [...state.lines, { key, productId, quantity: clamp(quantity), selections }],
          };
        }),
      setQuantity: (key, quantity) =>
        set((state) => ({
          lines:
            quantity <= 0
              ? state.lines.filter((l) => l.key !== key)
              : state.lines.map((l) => (l.key === key ? { ...l, quantity: clamp(quantity) } : l)),
        })),
      remove: (key) => set((state) => ({ lines: state.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: 'comanda.cart',
      // sessionStorage: sobrevive a una recarga, pero no queda guardado en el dispositivo.
      // Importante en un tótem compartido o en el celular de otra persona.
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ scope, lines }) => ({ scope, lines }),
    },
  ),
);
