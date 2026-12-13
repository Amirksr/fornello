"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { prefersReducedMotion } from "@/hooks";
import { findMenuItem } from "@/lib/cart";
import { fitInside, motionFor, placeCard, smooth, type Cutout } from "@/lib/float";

export const BOX = 240;
const FIT = 224;
const LAYERS = 7;
const SLICES = 32;
const HIDE_DELAY = 80;

const keyboardFocus = (element: Element) => {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
};

/** A pizza lies flat, tipped towards the viewer, and spins on its own axis like a turntable; stacked copies give the crust thickness. */
function Turntable({ cutout }: { cutout: Cutout }) {
  const { w } = fitInside(cutout.w, cutout.h, FIT);
  return (
    <div className="d3-seat" style={{ "--drop": `${Math.round(w * 0.22)}px` } as CSSProperties}>
      <div className="d3-wave" style={{ width: w, height: w }}>
        <div className="d3-plane">
          <div className="d3-spin">
            {Array.from({ length: LAYERS }, (_, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={cutout.src} alt="" draggable={false} className={i === 0 ? "d3-top" : "d3-under"} style={{ transform: `translateZ(${-i * 1.5}px)` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * A glass is wrapped round a cylinder that turns about its vertical axis: the photo covers the front half, its mirror image the
 * back half, so the glass shows both sides as it goes round.
 */
function Cylinder({ cutout }: { cutout: Cutout }) {
  const { w, h } = fitInside(cutout.w, cutout.h, FIT);
  const radius = w / 2;
  const arc = Math.PI * radius; // length of a half circle: the photo is stretched over it, which the curve takes back
  const slice = arc / SLICES;
  const step = 180 / SLICES;
  const parts = [false, true].flatMap((back) =>
    Array.from({ length: SLICES }, (_, i) => {
      const angle = (back ? 90 : -90) + (i + 0.5) * step;
      const column = back ? SLICES - 1 - i : i;
      return (
        <div
          key={`${back ? "b" : "f"}${i}`}
          className="d3-slice"
          style={{ width: slice + 0.6, marginLeft: -slice / 2, backgroundSize: `${arc}px 100%`, backgroundPosition: `${-column * slice}px 0`, transform: `rotateY(${angle}deg) translateZ(${radius}px)${back ? " scaleX(-1)" : ""}` }}
        />
      );
    }),
  );
  return (
    <div className="d3-wave" style={{ width: w, height: h }}>
      <div className="d3-drum" style={{ "--tex": `url("${cutout.src}")` } as CSSProperties}>
        {parts}
      </div>
    </div>
  );
}

/** A plated dish cannot show its other sides from one photo, so it turns left and right like a hologram. */
function Swing({ cutout }: { cutout: Cutout }) {
  const { w, h } = fitInside(cutout.w, cutout.h, FIT);
  return (
    <div className="d3-wave" style={{ width: w, height: h }}>
      <div className="d3-swing">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cutout.src} alt="" draggable={false} />
      </div>
    </div>
  );
}

/**
 * The dish under the pointer, cut out of its photo, floats above the pointer without any frame: it pops in, rides a gentle
 * wave over a soft shadow and turns in 3D (pizzas like a turntable, glasses on a cylinder, plated dishes swinging). It follows
 * the pointer with a little lag, goes below it near the top of the window and dims the other rows. Mouse and pen only
 * (nothing changes on touch screens); also shown for keyboard focus, hidden with Esc, and the motion is dropped for reduced
 * motion. Purely decorative: the name, description and price are on the row. Rows opt in with data-dish="<item id>".
 */
export function DishPreview({ cutouts }: { cutouts: Record<string, Cutout> }) {
  const [enabled, setEnabled] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const outer = useRef<HTMLDivElement>(null);
  const cutoutsRef = useRef(cutouts);

  useEffect(() => {
    cutoutsRef.current = cutouts;
  }, [cutouts]);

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

    const apply = () => {
      if (outer.current) outer.current.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
    };
    const frame = () => {
      pos.x = reduced ? target.x : smooth(pos.x, target.x, 0.2);
      pos.y = reduced ? target.y : smooth(pos.y, target.y, 0.2);
      const settled = Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) < 0.15;
      if (settled) {
        pos.x = target.x;
        pos.y = target.y;
      }
      apply();
      raf = settled || reduced ? 0 : requestAnimationFrame(frame);
    };
    const ensureLoop = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const show = (dish: string, x: number, y: number) => {
      clearTimeout(hideTimer);
      const place = placeCard({ x, y }, { w: window.innerWidth, h: window.innerHeight }, BOX);
      target.x = place.x;
      target.y = place.y;
      if (!shown) {
        shown = true;
        pos.x = place.x;
        pos.y = place.y;
        apply();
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
      return dish && cutoutsRef.current[dish] ? dish : null;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      last.x = event.clientX;
      last.y = event.clientY;
      if (!preloaded) {
        preloaded = true;
        for (const cutout of Object.values(cutoutsRef.current)) new Image().src = cutout.src;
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
  const cutout = id ? cutouts[id] : undefined;
  const motion = id ? motionFor(id, findMenuItem(id)?.category) : "swing";
  return (
    <div ref={outer} className="dish-float" data-show={visible && cutout ? "true" : "false"} data-motion={motion} aria-hidden="true">
      {cutout && (
        <div key={id} className="dish-float-card">
          <div className="d3">
            {motion === "turntable" && <Turntable cutout={cutout} />}
            {motion === "cylinder" && <Cylinder cutout={cutout} />}
            {motion === "swing" && <Swing cutout={cutout} />}
          </div>
          <div className="dish-float-shadow" />
        </div>
      )}
    </div>
  );
}
