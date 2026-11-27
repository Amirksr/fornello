"use client";
import { useRef } from "react";
import { MAX_QTY } from "@/lib/cart";
import { flyToCart } from "@/lib/fly";
import { formatMessage } from "@/lib/format";
import type { CartCopy } from "./CartProvider";
import { useCart } from "./CartProvider";

const icon = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/**
 * Add control of a menu row: one round "+" button that grows into "-  2  +" once the dish is in the order.
 * The "+" button keeps its place (and keyboard focus) in both states.
 */
export function AddToCart({ id, name, copy }: { id: string; name: string; copy: CartCopy }) {
  const { quantity, add, setQty, images, locale } = useCart();
  const plus = useRef<HTMLButtonElement>(null);
  const qty = quantity(id);

  const onAdd = () => {
    if (!add(id)) return;
    navigator.vibrate?.(12);
    if (plus.current) void flyToCart(plus.current, images[id]);
  };

  return (
    <div className="cart-add" data-active={qty > 0 ? "true" : undefined} role="group" aria-label={name}>
      {qty > 0 && (
        <>
          <button key="minus" type="button" className="cart-step" aria-label={formatMessage(copy.decrease, { name })} onClick={() => setQty(id, qty - 1)}>
            <svg {...icon}>
              <path d="M6 12h12" />
            </svg>
          </button>
          <span key="qty" className="cart-qty">
            {new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(qty)}
          </span>
        </>
      )}
      <button
        key="plus"
        ref={plus}
        type="button"
        className="cart-plus"
        aria-label={formatMessage(qty > 0 ? copy.increase : copy.add, { name })}
        disabled={qty >= MAX_QTY}
        onClick={onAdd}
      >
        <svg {...icon}>
          <path d="M12 6v12M6 12h12" />
        </svg>
      </button>
    </div>
  );
}
