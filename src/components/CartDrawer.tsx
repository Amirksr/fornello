"use client";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/hooks";
import { MAX_QTY, findMenuItem, lineTotal } from "@/lib/cart";
import { formatMessage } from "@/lib/format";
import { formatPrice } from "@/lib/menu";
import { useCart } from "./CartProvider";
import { ItemThumb } from "./ItemThumb";
import { OrderActions } from "./OrderActions";

/** Counts up (or down) to a new value; jumps straight there for reduced motion. */
function useCountUp(target: number) {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    if (prefersReducedMotion() || current.current === target) {
      current.current = target;
      setShown(target);
      return;
    }
    const from = current.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 380);
      current.current = t === 1 ? target : Math.round(from + (target - from) * (1 - Math.pow(1 - t, 3)));
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

const icon = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/**
 * The order panel: a native <dialog> (focus trap, Esc and an inert page for free), a side sheet on wide screens
 * on the reading-end side (so it mirrors in Persian) and a bottom sheet on phones.
 */
export function CartDrawer() {
  const { copy, locale, lines, count, total, open, setOpen, setQty, remove, clear, name } = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  const animatedTotal = useCountUp(total);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!copy) return null;
  const number = new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US");

  return (
    <dialog
      ref={ref}
      className="cart-drawer"
      aria-labelledby="cart-title"
      onClose={() => setOpen(false)}
      onClick={(event) => {
        if (event.target === ref.current) setOpen(false); // a click on the backdrop
      }}
    >
      <div className="cart-grab" aria-hidden="true" />
      <header className="flex items-start justify-between gap-4 px-5 pt-3 pb-3 md:pt-6">
        <div>
          <h2 id="cart-title" className="title font-display text-3xl text-fg uppercase">
            {copy.title}
          </h2>
          {count > 0 && <p className="mt-1 text-sm text-muted">{formatMessage(count === 1 ? copy.count.one : copy.count.other, { count: number.format(count) })}</p>}
        </div>
        <button type="button" className="cart-step" aria-label={copy.close} onClick={() => setOpen(false)}>
          <svg {...icon}>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      {lines.length === 0 ? (
        <div className="grid flex-1 place-content-center justify-items-center gap-3 px-8 py-12 text-center">
          <ItemThumb id="" category="pizzas" size={96} />
          <p className="font-display text-2xl text-fg">{copy.empty}</p>
          <p className="max-w-64 text-sm text-muted">{copy.emptyHint}</p>
        </div>
      ) : (
        <ul className="cart-list">
          {lines.map((line) => {
            const item = findMenuItem(line.id);
            if (!item) return null;
            const label = name(line.id);
            return (
              <li key={line.id} className="flex items-center gap-3 border-b border-line py-3">
                <ItemThumb id={line.id} size={64} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg font-semibold text-fg">{label}</p>
                  <p className="text-sm text-muted">{formatPrice(item.price, locale)}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button type="button" className="cart-step" aria-label={formatMessage(copy.decrease, { name: label })} onClick={() => setQty(line.id, line.qty - 1)}>
                      <svg {...icon}>
                        <path d="M6 12h12" />
                      </svg>
                    </button>
                    <span className="min-w-6 text-center font-bold tabular-nums">{number.format(line.qty)}</span>
                    <button type="button" className="cart-step" aria-label={formatMessage(copy.increase, { name: label })} disabled={line.qty >= MAX_QTY} onClick={() => setQty(line.id, line.qty + 1)}>
                      <svg {...icon}>
                        <path d="M12 6v12M6 12h12" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="font-bold text-accent">{formatPrice(lineTotal(line), locale)}</span>
                  <button type="button" className="cart-step cart-step-quiet" aria-label={formatMessage(copy.remove, { name: label })} onClick={() => remove(line.id)}>
                    <svg {...icon}>
                      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                    </svg>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <footer className="cart-foot">
        {lines.length > 0 && (
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm text-muted">{copy.total}</span>
            <span className="font-display text-3xl font-semibold text-accent" data-testid="cart-total">
              {number.format(animatedTotal)} <span className="text-base font-normal text-muted">{copy.currency}</span>
            </span>
          </div>
        )}
        <OrderActions />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="btn-outline" onClick={() => setOpen(false)}>
            {copy.keepBrowsing}
          </button>
          {lines.length > 0 && (
            <button type="button" className="cart-link" onClick={clear}>
              {copy.clear}
            </button>
          )}
        </div>
      </footer>
    </dialog>
  );
}
