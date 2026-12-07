"use client";
import { useEffect, useState } from "react";
import { buildOrderMessage, copyText, orderLinks } from "@/lib/order";
import { site } from "@/lib/site";
import { useCart } from "./CartProvider";

/** Ways to send the order: copy, the phone's share sheet, WhatsApp, Telegram and, when a number is set, a call. */
export function OrderActions() {
  const { lines, locale, copy, announce } = useCart();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  if (!copy || lines.length === 0) return null;
  const message = buildOrderMessage(lines, locale, copy);
  if (!message) return null;
  const links = orderLinks(message, site.phone, `${window.location.origin}/${locale}/menu`);
  const canShare = typeof navigator.share === "function";

  const onCopy = async () => {
    if (await copyText(message)) {
      setCopied(true);
      announce(copy.order.copied);
    }
  };
  const onShare = () => {
    navigator.share({ text: message }).catch(() => {
      /* the person closed the share sheet */
    });
  };

  return (
    <section aria-label={copy.order.send} className="grid gap-2">
      <h3 className="text-sm font-bold text-fg">{copy.order.send}</h3>
      <div className="order-actions">
        <button type="button" className="btn-gold" onClick={onCopy}>
          {copied ? copy.order.copied : copy.order.copy}
        </button>
        {canShare && (
          <button type="button" className="btn-outline" onClick={onShare}>
            {copy.order.share}
          </button>
        )}
        <a className="btn-outline" href={links.whatsapp} target="_blank" rel="noopener noreferrer">
          {copy.order.whatsapp}
        </a>
        <a className="btn-outline" href={links.telegram} target="_blank" rel="noopener noreferrer">
          {copy.order.telegram}
        </a>
        {links.call && (
          <a className="btn-outline" href={links.call}>
            {copy.order.call}
          </a>
        )}
      </div>
      <p className="text-xs leading-relaxed text-muted">{copy.order.note}</p>
    </section>
  );
}
