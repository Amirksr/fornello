import fs from "node:fs";
import path from "node:path";
import { menu, menuCategoryIds } from "./menu";

const EXTENSIONS = ["avif", "webp", "jpg", "jpeg", "png"];

/**
 * Maps file names to dish photos: `<id>.<ext>` (avif, webp, jpg, jpeg or png) for a known item id becomes
 * `/menu/<file>`; the first extension in EXTENSIONS wins when there are several. Pure, so it is easy to test.
 */
export function mapMenuImages(files: string[]): Record<string, string> {
  const ids = new Set(menuCategoryIds.flatMap((category) => menu[category].map((item) => item.id)));
  const found: Record<string, string> = {};
  for (const ext of EXTENSIONS) {
    for (const file of files) {
      const match = /^(.+)\.([a-z0-9]+)$/i.exec(file);
      if (!match || match[2]!.toLowerCase() !== ext) continue;
      const id = match[1]!;
      if (ids.has(id) && !(id in found)) found[id] = `/menu/${file}`;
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
