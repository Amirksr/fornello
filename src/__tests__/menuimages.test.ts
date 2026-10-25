/** @jest-environment node */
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

describe("getMenuImages", () => {
  it("finds the photos that ship with the project", () => {
    const images = getMenuImages();
    for (const id of ["margherita", "quattro-formaggi", "diavola", "capricciosa", "fornello"]) expect(images[id]).toBe(`/menu/${id}.jpg`);
  });
});
