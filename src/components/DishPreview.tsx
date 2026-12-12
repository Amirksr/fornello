"use client";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/hooks";
import { placeCard, smooth, tiltFrom } from "@/lib/float";
import { thumbUrl } from "@/lib/fly";
import { useCart } from "./CartProvider";

export const PREVIEW_SIZE = 232;
const HIDE_DELAY = 80;

const keyboardFocus = (element: Element) => {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
};

/**
 * The photo of the dish under the pointer floats next to it, above the menu: it pops in, bobs gently over a soft
 * shadow that makes it look lifted, follows the pointer with a little lag and leans in the direction it travels.
 * Mouse and pen only (nothing changes on touch screens); also shown for keyboard focus, hidden with Esc, and the
 * motion is dropped for reduced motion. Purely decorative: the dish's name, description and price are on the row.
 * Rows opt in with data-dish="<item id>"; the photo comes from the same folder convention as the cart.
 */
export function DishPreview() {
  const { images } = useCart();
  const [enabled, setEnabled] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const outer = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const imagesRef = useRef(images);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    setEnabled(typeof window.matchMedia === "function" && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const reduced = prefersReducedMotion();
    const pos = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    const last = { x: 0, y: 0 };
    let shown = false;
    let raf = 0;
    let hideTimer = 0;
    let preloaded = false;

    const apply = (vx: number, vy: number) => {
      if (outer.current) outer.current.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
      if (tilt.current) {
        const t = reduced ? { rotateX: 0, rotateY: 0, rotateZ: 0 } : tiltFrom(vx, vy);
        tilt.current.style.transform = `perspective(700px) rotateX(${t.rotateX.toFixed(1)}deg) rotateY(${t.rotateY.toFixed(1)}deg) rotateZ(${t.rotateZ.toFixed(1)}deg)`;
      }
    };
    const frame = () => {
      const vx = target.x - pos.x;
      const vy = target.y - pos.y;
      pos.x = reduced ? target.x : smooth(pos.x, target.x, 0.2);
      pos.y = reduced ? target.y : smooth(pos.y, target.y, 0.2);
      const settled = Math.abs(vx) + Math.abs(vy) < 0.15;
      if (settled) {
        pos.x = target.x;
        pos.y = target.y;
      }
      apply(settled ? 0 : vx, settled ? 0 : vy);
      raf = settled || reduced ? 0 : requestAnimationFrame(frame);
    };
    const ensureLoop = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const show = (dish: string, x: number, y: number) => {
      clearTimeout(hideTimer);
      const place = placeCard({ x, y }, { w: window.innerWidth, h: window.innerHeight }, PREVIEW_SIZE);
      target.x = place.x;
      target.y = place.y;
      if (!shown) {
        shown = true;
        pos.x = place.x;
        pos.y = place.y;
        apply(0, 0);
      }
      setId(dish);
      setVisible(true);
      ensureLoop();
    };
    const hide = () => {
      clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        shown = false;
        setVisible(false);
      }, HIDE_DELAY);
    };
    const dishOf = (element: Element | null) => {
      const dish = (element?.closest?.("[data-dish]") as HTMLElement | null)?.dataset.dish;
      return dish && imagesRef.current[dish] ? dish : null;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      last.x = event.clientX;
      last.y = event.clientY;
      if (!preloaded) {
        preloaded = true;
        for (const src of Object.values(imagesRef.current)) new Image().src = thumbUrl(src, 640);
      }
      const dish = dishOf(event.target as Element);
      if (dish) show(dish, event.clientX, event.clientY);
      else hide();
    };
    const onScroll = () => {
      if (!shown) return;
      const dish = dishOf(document.elementFromPoint?.(last.x, last.y) ?? null);
      if (dish) show(dish, last.x, last.y);
      else hide();
    };
    const onFocusIn = (event: FocusEvent) => {
      const element = event.target as Element;
      if (!keyboardFocus(element)) return;
      const row = element.closest?.("[data-dish]") as HTMLElement | null;
      const dish = dishOf(row);
      if (!row || !dish) return;
      const box = row.getBoundingClientRect();
      show(dish, box.left + box.width * 0.7, box.top + box.height / 2);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      clearTimeout(hideTimer);
      shown = false;
      setVisible(false);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", hide);
    document.addEventListener("keydown", onKey);
    document.documentElement.addEventListener("mouseleave", hide);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("blur", hide);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("keydown", onKey);
      document.documentElement.removeEventListener("mouseleave", hide);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("blur", hide);
      cancelAnimationFrame(raf);
      clearTimeout(hideTimer);
    };
  }, [enabled]);

  if (!enabled) return null;
  const src = id ? images[id] : undefined;
  return (
    <div ref={outer} className="dish-float" data-show={visible && src ? "true" : "false"} aria-hidden="true">
      <div ref={tilt} className="dish-float-tilt">
        {src && (
          <div key={id} className="dish-float-card">
            {/* decorative and already optimised (the same thumbnail URL next/image would build) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbUrl(src, 640)} alt="" width={PREVIEW_SIZE} height={PREVIEW_SIZE} draggable={false} />
          </div>
        )}
        <div className="dish-float-shadow" />
      </div>
    </div>
  );
}
