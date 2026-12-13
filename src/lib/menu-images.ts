import fs from "node:fs";
import path from "node:path";
import type { Cutout } from "./float";
import { menu, menuCategoryIds } from "./menu";

const EXTENSIONS = ["avif", "webp", "jpg", "jpeg", "png"];

/**
 * Maps file names to dish photos: `<id>.<ext>` (avif, webp, jpg, jpeg or png) for a known item id becomes
 * `<base><file>`; the first extension in EXTENSIONS wins when there are several. Pure, so it is easy to test.
 */
export function mapMenuImages(files: string[], base = "/menu/"): Record<string, string> {
  const ids = new Set(menuCategoryIds.flatMap((category) => menu[category].map((item) => item.id)));
  const found: Record<string, string> = {};
  for (const ext of EXTENSIONS) {
    for (const file of files) {
      const match = /^(.+)\.([a-z0-9]+)$/i.exec(file);
      if (!match || match[2]!.toLowerCase() !== ext) continue;
      const id = match[1]!;
      if (ids.has(id) && !(id in found)) found[id] = `${base}${file}`;
    }
  }
  return found;
}

/**
 * Photos of dishes: every file `public/menu/<id>.<ext>` is picked up automatically at build time, no code change.
 * Server only. The folder is a fixed path on purpose: a dynamic path would make Next trace (and deploy) the whole project.
 */
export function getMenuImages(): Record<string, string> {
  try {
    return mapMenuImages(fs.readdirSync(path.join(process.cwd(), "public", "menu")));
  } catch {
    return {}; // no folder yet
  }
}

/** The pixel size stored in the header of a WebP file (VP8X, lossy VP8 or lossless VP8L), or null if it is not one. */
export function readWebpSize(bytes: Uint8Array): { w: number; h: number } | null {
  if (bytes.length < 30) return null;
  const text = (from: number, length: number) => String.fromCharCode(...bytes.subarray(from, from + length));
  if (text(0, 4) !== "RIFF" || text(8, 4) !== "WEBP") return null;
  const kind = text(12, 4);
  if (kind === "VP8X") {
    return { w: 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16)), h: 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16)) };
  }
  if (kind === "VP8 ") {
    return { w: (bytes[26]! | (bytes[27]! << 8)) & 0x3fff, h: (bytes[28]! | (bytes[29]! << 8)) & 0x3fff };
  }
  if (kind === "VP8L" && bytes[20] === 0x2f) {
    return { w: 1 + (((bytes[22]! & 0x3f) << 8) | bytes[21]!), h: 1 + (((bytes[24]! & 0x0f) << 10) | (bytes[23]! << 2) | ((bytes[22]! & 0xc0) >> 6)) };
  }
  return null;
}

/**
 * The dishes cut out of their photos for the hover preview: `public/menu/cutout/<id>.webp` (see scripts/make-cutouts.py),
 * with the pixel size read from each file. Server only; fixed path for the same reason as getMenuImages.
 */
export function getMenuCutouts(): Record<string, Cutout> {
  const dir = path.join(process.cwd(), "public", "menu", "cutout");
  let files: string[];
  try {
    files = fs.readdirSync(dir);
  } catch {
    return {};
  }
  const cutouts: Record<string, Cutout> = {};
  for (const [id, src] of Object.entries(mapMenuImages(files, "/menu/cutout/"))) {
    let size: { w: number; h: number } | null = null;
    try {
      size = readWebpSize(fs.readFileSync(path.join(dir, src.split("/").pop()!)).subarray(0, 40));
    } catch {
      /* unreadable: fall back to a square */
    }
    cutouts[id] = { src, w: size?.w ?? 640, h: size?.h ?? 640 };
  }
  return cutouts;
}
