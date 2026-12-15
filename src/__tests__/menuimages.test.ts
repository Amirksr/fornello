/** @jest-environment node */
import fs from "node:fs";
import path from "node:path";
import { menu, menuCategoryIds } from "@/lib/menu";
import { getMenuCutouts, getMenuImages, mapMenuImages, readWebpSize } from "@/lib/menu-images";

describe("mapMenuImages", () => {
  it("maps <id>.<ext> to a public path", () => {
    expect(mapMenuImages(["margherita.jpg", "tiramisu.webp"])).toEqual({ margherita: "/menu/margherita.jpg", tiramisu: "/menu/tiramisu.webp" });
  });

  it("ignores unknown ids, non-images and files without an extension", () => {
    expect(mapMenuImages(["pasta.jpg", "margherita.txt", "README", "diavola.png"])).toEqual({ diavola: "/menu/diavola.png" });
  });

  it("prefers modern formats when several files exist for one item", () => {
    expect(mapMenuImages(["lemonade.jpg", "lemonade.avif", "lemonade.png"])).toEqual({ lemonade: "/menu/lemonade.avif" });
  });

  it("is case-insensitive about the extension", () => {
    expect(mapMenuImages(["doogh.JPG"])).toEqual({ doogh: "/menu/doogh.JPG" });
  });

  it("returns nothing for an empty folder", () => {
    expect(mapMenuImages([])).toEqual({});
  });
});

describe("mapMenuImages with another base", () => {
  it("builds paths under the given folder", () => {
    expect(mapMenuImages(["margherita.webp", "pasta.webp"], "/menu/cutout/")).toEqual({ margherita: "/menu/cutout/margherita.webp" });
  });
});

describe("readWebpSize", () => {
  const riff = (kind: string, length = 40) => {
    const bytes = new Uint8Array(length);
    bytes.set([...("RIFF" + "\0\0\0\0" + "WEBP" + kind)].map((c) => c.charCodeAt(0)));
    return bytes;
  };

  it("reads an extended header (VP8X, what the cutouts use)", () => {
    const bytes = riff("VP8X");
    bytes.set([299 & 255, 299 >> 8, 0, 639 & 255, 639 >> 8, 0], 24); // width - 1 and height - 1, 24 bits each
    expect(readWebpSize(bytes)).toEqual({ w: 300, h: 640 });
  });

  it("reads a lossy header (VP8)", () => {
    const bytes = riff("VP8 ");
    bytes.set([200, 1, 100, 2], 26); // 456 x 612
    expect(readWebpSize(bytes)).toEqual({ w: 456, h: 612 });
  });

  it("reads a lossless header (VP8L)", () => {
    const [w, h] = [300, 200];
    const bytes = riff("VP8L");
    bytes[20] = 0x2f;
    bytes[21] = (w - 1) & 0xff;
    bytes[22] = (((w - 1) >> 8) & 0x3f) | (((h - 1) & 0x03) << 6);
    bytes[23] = ((h - 1) >> 2) & 0xff;
    bytes[24] = ((h - 1) >> 10) & 0x0f;
    expect(readWebpSize(bytes)).toEqual({ w, h });
  });

  it("returns null for anything else", () => {
    expect(readWebpSize(new Uint8Array(10))).toBeNull();
    expect(readWebpSize(new Uint8Array(40))).toBeNull();
    expect(readWebpSize(riff("JUNK"))).toBeNull();
  });
});

describe("photos that ship with the project", () => {
  const dir = path.join(process.cwd(), "public", "menu");
  const files = fs.readdirSync(dir).filter((file) => fs.statSync(path.join(dir, file)).isFile());
  const ids = menuCategoryIds.flatMap((category) => menu[category].map((item) => item.id));

  it("are all named after a menu item id (a typo such as margherita_0A would be ignored)", () => {
    for (const file of files) expect({ file, found: Object.keys(mapMenuImages([file])).length }).toEqual({ file, found: 1 });
  });

  it("are light enough for the page (under 150 KB each)", () => {
    for (const file of files) expect(fs.statSync(path.join(dir, file)).size).toBeLessThan(150 * 1024);
  });

  it("cover every dish on the menu", () => {
    const images = getMenuImages();
    expect(ids).toHaveLength(17);
    for (const id of ids) expect(images[id]).toMatch(new RegExp(`^/menu/${id}\\.(avif|webp|jpg|png)$`));
  });
});

describe("cutouts that ship with the project", () => {
  const dir = path.join(process.cwd(), "public", "menu", "cutout");
  const files = fs.readdirSync(dir);
  const ids = menuCategoryIds.flatMap((category) => menu[category].map((item) => item.id));

  it("are all named after a menu item id and light (under 120 KB each)", () => {
    for (const file of files) {
      expect({ file, found: Object.keys(mapMenuImages([file])).length }).toEqual({ file, found: 1 });
      expect(fs.statSync(path.join(dir, file)).size).toBeLessThan(120 * 1024);
    }
  });

  it("exist for every dish, with their real pixel size", () => {
    const cutouts = getMenuCutouts();
    expect(Object.keys(cutouts).sort()).toEqual([...ids].sort());
    for (const id of ids) {
      const { src, w, h } = cutouts[id]!;
      expect(src).toBe(`/menu/cutout/${id}.webp`);
      expect(Math.max(w, h)).toBe(640);
      expect(Math.min(w, h)).toBeGreaterThan(100);
    }
  });

  it("make the pizzas, the only dishes that turn, square (they spin round their centre) and keep the others in their own proportions", () => {
    const cutouts = getMenuCutouts();
    const pizzas = ["margherita", "marinara", "diavola", "quattro-formaggi", "capricciosa", "fornello"];
    for (const id of pizzas) expect({ id, size: [cutouts[id]!.w, cutouts[id]!.h] }).toEqual({ id, size: [640, 640] });
    for (const id of ids.filter((dish) => !pizzas.includes(dish))) expect({ id, square: cutouts[id]!.w === cutouts[id]!.h }).toEqual({ id, square: false });
    for (const id of ["lemonade", "doogh", "sparkling-water"]) expect(cutouts[id]!.h).toBeGreaterThan(cutouts[id]!.w);
  });
});
