/** A dish cut out of its photo (transparent WebP) with its pixel size, so the preview can keep its proportions. */
export type Cutout = { src: string; w: number; h: number };

/**
 * How a dish moves: dishes that are photographed from above lie flat and spin like a turntable; the glasses and the dishes
 * photographed from the side only bob up and down (turning a side view would show the picture upside down).
 */
export type DishMotion = "turntable" | "float";

const UPRIGHT = new Set(["lemonade", "doogh", "sparkling-water", "tiramisu", "panna-cotta", "espresso"]);

export function motionFor(id: string): DishMotion {
  return UPRIGHT.has(id) ? "float" : "turntable";
}

/** Distance in px between the stacked copies that give a turning dish its thickness: tall dishes get more. */
export function layerGap(id: string): number {
  return id === "arancini" ? 2.8 : 1.5;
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
