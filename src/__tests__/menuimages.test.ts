/** @jest-environment node */
import fs from "node:fs";
import path from "node:path";
import { menu, menuCategoryIds } from "@/lib/menu";
import { getMenuImages, mapMenuImages } from "@/lib/menu-images";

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

describe("photos that ship with the project", () => {
  const dir = path.join(process.cwd(), "public", "menu");
  const files = fs.readdirSync(dir);

  it("are all named after a menu item id (a typo such as margherita_0A would be ignored)", () => {
    for (const file of files) expect({ file, found: Object.keys(mapMenuImages([file])).length }).toEqual({ file, found: 1 });
  });

  it("are light enough for the page (under 150 KB each)", () => {
    for (const file of files) expect(fs.statSync(path.join(dir, file)).size).toBeLessThan(150 * 1024);
  });

  it("cover every dish on the menu", () => {
    const images = getMenuImages();
    const ids = menuCategoryIds.flatMap((category) => menu[category].map((item) => item.id));
    expect(ids).toHaveLength(17);
    for (const id of ids) expect(images[id]).toMatch(new RegExp(`^/menu/${id}\\.(avif|webp|jpg|png)$`));
  });
});
