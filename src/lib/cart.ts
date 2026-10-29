import { menu, menuCategoryIds, type MenuCategoryId, type MenuItem } from "./menu";

/** The cart stores only ids and quantities; names and prices always come from lib/menu.ts. */
export type CartLine = { id: string; qty: number };
export type CartAction =
  | { type: "add"; id: string }
  | { type: "set"; id: string; qty: number }
  | { type: "remove"; id: string }
  | { type: "clear" }
  | { type: "replace"; lines: unknown };

export const MAX_QTY = 20;
export const CART_KEY = "fornello-cart-v1";

const byId = new Map<string, MenuItem & { category: MenuCategoryId }>(
  menuCategoryIds.flatMap((category) => menu[category].map((item) => [item.id, { ...item, category }] as const)),
);

export function findMenuItem(id: string) {
  return byId.get(id);
}

/** Keeps only known items with whole quantities from 1 to MAX_QTY and merges duplicates (first position wins). */
export function sanitizeCart(input: unknown): CartLine[] {
  if (!Array.isArray(input)) return [];
  const merged = new Map<string, number>();
  for (const entry of input) {
    if (!entry || typeof entry !== "object") continue;
    const { id, qty } = entry as { id?: unknown; qty?: unknown };
    const amount = Math.floor(Number(qty));
    if (typeof id !== "string" || !byId.has(id) || !Number.isFinite(amount) || amount < 1) continue;
    merged.set(id, Math.min(MAX_QTY, (merged.get(id) ?? 0) + amount));
  }
  return Array.from(merged, ([id, qty]) => ({ id, qty }));
}

export function cartReducer(state: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "add": {
      if (!byId.has(action.id)) return state;
      const existing = state.find((line) => line.id === action.id);
      if (!existing) return [...state, { id: action.id, qty: 1 }];
      if (existing.qty >= MAX_QTY) return state;
      return state.map((line) => (line.id === action.id ? { ...line, qty: line.qty + 1 } : line));
    }
    case "set": {
      if (!byId.has(action.id) || !Number.isFinite(action.qty)) return state;
      const qty = Math.min(MAX_QTY, Math.floor(action.qty));
      if (qty < 1) return state.filter((line) => line.id !== action.id);
      return state.some((line) => line.id === action.id)
        ? state.map((line) => (line.id === action.id ? { ...line, qty } : line))
        : [...state, { id: action.id, qty }];
    }
    case "remove":
      return state.some((line) => line.id === action.id) ? state.filter((line) => line.id !== action.id) : state;
    case "clear":
      return state.length ? [] : state;
    case "replace":
      return sanitizeCart(action.lines);
  }
}

export const quantityOf = (lines: CartLine[], id: string) => lines.find((line) => line.id === id)?.qty ?? 0;
export const cartCount = (lines: CartLine[]) => lines.reduce((sum, line) => sum + line.qty, 0);
export const lineTotal = (line: CartLine) => (byId.get(line.id)?.price ?? 0) * line.qty;
export const cartTotal = (lines: CartLine[]) => lines.reduce((sum, line) => sum + lineTotal(line), 0);

export const serializeCart = (lines: CartLine[]) => JSON.stringify(sanitizeCart(lines));

/** Reads a stored cart; anything unexpected (corrupt JSON, old format, tampering) gives an empty or cleaned cart. */
export function parseCart(raw: string | null | undefined): CartLine[] {
  if (!raw) return [];
  try {
    return sanitizeCart(JSON.parse(raw));
  } catch {
    return [];
  }
}
