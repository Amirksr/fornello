import { prefersReducedMotion } from "@/hooks";

/** The optimised thumbnail URL that next/image would use (w must be one of Next's default image sizes). */
export const thumbUrl = (src: string, width = 96) => `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;

/**
 * A small photo (or an accent dot) flies in an arc from `from` to the cart button. Resolves when it lands.
 * Does nothing for reduced motion, without a cart button or without the Web Animations API.
 */
export function flyToCart(from: Element, imageSrc?: string): Promise<void> {
  if (typeof document === "undefined" || prefersReducedMotion()) return Promise.resolve();
  const target = document.querySelector("[data-cart-button]");
  if (!target) return Promise.resolve();
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  if (!b.width || !b.height) return Promise.resolve();

  const size = 44;
  const dot = document.createElement("div");
  dot.setAttribute("aria-hidden", "true");
  Object.assign(dot.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "999px",
    zIndex: "60",
    pointerEvents: "none",
    backgroundColor: "var(--accent)",
    ...(imageSrc ? { backgroundImage: `url("${thumbUrl(imageSrc)}")`, backgroundSize: "cover", backgroundPosition: "center" } : {}),
    boxShadow: "0 0 0 2px var(--accent), 0 0.5rem 1.5rem rgb(0 0 0 / 0.5)",
  });
  if (typeof dot.animate !== "function") return Promise.resolve();
  document.body.appendChild(dot);

  const x0 = a.left + a.width / 2 - size / 2;
  const y0 = a.top + a.height / 2 - size / 2;
  const x1 = b.left + b.width / 2 - size / 2;
  const y1 = b.top + b.height / 2 - size / 2;
  const peakX = (x0 + x1) / 2;
  const peakY = Math.min(y0, y1) - 80;
  const animation = dot.animate(
    [
      { transform: `translate(${x0}px, ${y0}px) scale(1)`, opacity: 1 },
      { transform: `translate(${peakX}px, ${peakY}px) scale(0.85)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${x1}px, ${y1}px) scale(0.25)`, opacity: 0.2 },
    ],
    { duration: 650, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
  );
  return animation.finished.then(
    () => dot.remove(),
    () => dot.remove(),
  );
}
