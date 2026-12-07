import { cartTotal, findMenuItem, lineTotal, type CartLine } from "./cart";
import type { Dictionary } from "./dictionaries";
import type { Locale } from "./i18n";
import { formatPrice } from "./menu";

/** The order as plain text in the page's language, ready to be pasted or sent. Empty for an empty cart. */
export function buildOrderMessage(lines: CartLine[], locale: Locale, copy: Dictionary["cart"]): string {
  const known = lines.filter((line) => findMenuItem(line.id));
  if (known.length === 0) return "";
  const number = new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US");
  const rows = known.map((line) => `${number.format(line.qty)} × ${findMenuItem(line.id)!.name[locale]} — ${formatPrice(lineTotal(line), locale)}`);
  return [copy.order.title, "", ...rows, "", `${copy.total}: ${formatPrice(cartTotal(known), locale)} ${copy.currency}`].join("\n");
}

/** Share targets. With an empty phone the WhatsApp link lets the person pick the contact; no call link is made. */
export function orderLinks(message: string, phone: string, pageUrl: string) {
  const text = encodeURIComponent(message);
  const digits = phone.replace(/\D/g, "");
  return {
    whatsapp: `https://wa.me/${digits}?text=${text}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${text}`,
    call: digits ? `tel:+${digits}` : null,
  };
}

/** Copies text; falls back to a hidden textarea where the Clipboard API is missing. Resolves false if both fail. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      Object.assign(area.style, { position: "fixed", opacity: "0" });
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
