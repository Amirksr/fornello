"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";
import { CART_KEY, MAX_QTY, cartCount, cartReducer, cartTotal, findMenuItem, parseCart, quantityOf, serializeCart, type CartLine } from "@/lib/cart";
import type { Dictionary } from "@/lib/dictionaries";
import { formatMessage } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

export type CartCopy = Dictionary["cart"];

type CartContextValue = {
  locale: Locale;
  copy: CartCopy | null;
  /** Photos by item id (from public/menu). */
  images: Record<string, string>;
  lines: CartLine[];
  count: number;
  total: number;
  /** False until the saved cart has been read, so server and first client render match. */
  ready: boolean;
  quantity: (id: string) => number;
  add: (id: string) => boolean;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  announce: (message: string) => void;
  name: (id: string) => string;
};

/** Without a provider (tests, isolated rendering) the cart is simply empty and inert. */
const inert: CartContextValue = {
  locale: "en",
  copy: null,
  images: {},
  lines: [],
  count: 0,
  total: 0,
  ready: false,
  quantity: () => 0,
  add: () => false,
  setQty: () => {},
  remove: () => {},
  clear: () => {},
  open: false,
  setOpen: () => {},
  announce: () => {},
  name: (id) => id,
};

const CartContext = createContext<CartContextValue>(inert);
export const useCart = () => useContext(CartContext);

export function CartProvider({ locale, copy, images, children }: { locale: Locale; copy: CartCopy; images: Record<string, string>; children: ReactNode }) {
  const [lines, dispatch] = useReducer(cartReducer, [] as CartLine[]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState({ text: "", n: 0 });

  // Read the saved cart once, then keep it in sync with other tabs.
  useEffect(() => {
    try {
      dispatch({ type: "replace", lines: parseCart(localStorage.getItem(CART_KEY)) });
    } catch {
      /* storage can be blocked; the cart then lives only in memory */
    }
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === CART_KEY) dispatch({ type: "replace", lines: parseCart(event.newValue) });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(CART_KEY, serializeCart(lines));
    } catch {
      /* see above */
    }
  }, [lines, ready]);

  const name = useCallback((id: string) => findMenuItem(id)?.name[locale] ?? id, [locale]);
  const announce = useCallback((text: string) => setMessage((previous) => ({ text, n: previous.n + 1 })), []);

  const add = useCallback(
    (id: string) => {
      const before = quantityOf(lines, id);
      if (!findMenuItem(id)) return false;
      if (before >= MAX_QTY) {
        announce(formatMessage(copy.maxReached, { max: MAX_QTY }));
        return false;
      }
      dispatch({ type: "add", id });
      announce(formatMessage(copy.added, { name: name(id), count: new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(cartCount(lines) + 1) }));
      return true;
    },
    [lines, copy, locale, name, announce],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      locale,
      copy,
      images,
      lines,
      count: cartCount(lines),
      total: cartTotal(lines),
      ready,
      quantity: (id) => quantityOf(lines, id),
      add,
      setQty: (id, qty) => dispatch({ type: "set", id, qty }),
      remove: (id) => {
        dispatch({ type: "remove", id });
        announce(formatMessage(copy.removed, { name: name(id) }));
      },
      clear: () => dispatch({ type: "clear" }),
      open,
      setOpen,
      announce,
      name,
    }),
    [locale, copy, images, lines, ready, add, open, announce, name],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="sr-only" key={message.n}>
        {message.text}
      </div>
    </CartContext.Provider>
  );
}
