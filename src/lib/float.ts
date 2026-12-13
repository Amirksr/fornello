import type { MenuCategoryId } from "./menu";

/** A dish cut out of its photo (transparent WebP) with its pixel size, so the preview can keep its proportions. */
export type Cutout = { src: string; w: number; h: number };

/** How a dish turns: pizzas lie flat and spin like a turntable, glasses are wrapped round a turning cylinder, the rest swing. */
export type DishMotion = "turntable" | "cylinder" | "swing";

const CYLINDERS = new Set(["lemonade", "doogh", "sparkling-water"]);

export function motionFor(id: string, category?: MenuCategoryId): DishMotion {
  if (category === "pizzas") return "turntable";
  return CYLINDERS.has(id) ? "cylinder" : "swing";
}

/** The largest size with the same proportions that fits in a `max` x `max` box. */
export function fitInside(w: number, h: number, max: number) {
  const scale = Math.min(max / w, max / h);
  return { w: Math.round(w * scale), h: Math.round(h * scale) };
}

export type Placement = { x: number; y: number; side: "above" | "below" };

/**
 * Where the floating dish goes for a pointer at `cursor`: centred on it and floating above it with a gap, so the
 * row under the pointer stays fully readable; below the pointer when there is no room above. Always kept inside the
 * viewport. Returns the top-left corner of the box.
 */
export function placeCard(cursor: { x: number; y: number }, viewport: { w: number; h: number }, size: number, gap = 44, margin = 12): Placement {
  const fitsAbove = cursor.y - gap - size >= margin;
  const side = fitsAbove ? "above" : "below";
  const rawY = fitsAbove ? cursor.y - gap - size : cursor.y + gap;
  const x = Math.min(Math.max(cursor.x - size / 2, margin), Math.max(margin, viewport.w - size - margin));
  const y = Math.min(Math.max(rawY, margin), Math.max(margin, viewport.h - size - margin));
  return { x, y, side };
}

/** One step of exponential smoothing from `current` towards `target` (factor 0 stays, 1 jumps). */
export const smooth = (current: number, target: number, factor: number) => current + (target - current) * factor;
