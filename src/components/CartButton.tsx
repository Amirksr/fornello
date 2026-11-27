"use client";
import type { Locale } from "@/lib/i18n";
import { useCart } from "./CartProvider";

/** Header button with a bag icon and a badge that pops whenever the count changes. */
export function CartButton({ label, locale }: { label: string; locale: Locale }) {
  const { count, ready, setOpen } = useCart();
  const shown = new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(count);
  const visible = ready && count > 0;
  return (
    <button type="button" data-cart-button aria-haspopup="dialog" aria-label={visible ? `${label} (${shown})` : label} onClick={() => setOpen(true)} className="cart-button">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 8h14l-1 12H6Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      {visible && (
        <span key={count} className="cart-badge" aria-hidden="true">
          {shown}
        </span>
      )}
    </button>
  );
}
