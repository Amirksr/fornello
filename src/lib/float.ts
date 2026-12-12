export type Placement = { x: number; y: number; side: "above" | "below" };

/**
 * Where the floating dish photo goes for a pointer at `cursor`: centred on it and floating above it with a gap, so the
 * row under the pointer stays fully readable; below the pointer when there is no room above. Always kept inside the
 * viewport. Returns the top-left corner of the card.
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

const clamp = (value: number, max: number) => {
  const result = Math.max(-max, Math.min(max, value));
  return Object.is(result, -0) ? 0 : result;
};

/** A little 3D lean in the direction the card is still travelling (velocity in px per frame), in degrees. */
export function tiltFrom(vx: number, vy: number, max = 10) {
  return { rotateZ: clamp(vx * 0.35, max), rotateY: clamp(vx * 0.3, max), rotateX: clamp(-vy * 0.3, max) };
}
