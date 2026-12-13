import { fitInside, layerGap, motionFor, placeCard, smooth } from "@/lib/float";
import { menu, menuCategoryIds } from "@/lib/menu";

const viewport = { w: 1000, h: 700 };

describe("placeCard", () => {
  it("floats above the pointer, centred on it", () => {
    expect(placeCard({ x: 500, y: 450 }, viewport, 232)).toEqual({ x: 384, y: 174, side: "above" });
  });

  it("goes below the pointer when there is no room above", () => {
    expect(placeCard({ x: 500, y: 200 }, viewport, 232)).toEqual({ x: 384, y: 244, side: "below" });
  });

  it("switches exactly where the card would touch the top margin", () => {
    expect(placeCard({ x: 500, y: 288 }, viewport, 232).side).toBe("above"); // 288 - 44 - 232 = 12
    expect(placeCard({ x: 500, y: 287 }, viewport, 232).side).toBe("below");
  });

  it("keeps the card inside the viewport at the sides", () => {
    expect(placeCard({ x: 10, y: 450 }, viewport, 232).x).toBe(12);
    expect(placeCard({ x: 990, y: 450 }, viewport, 232).x).toBe(1000 - 232 - 12);
  });

  it("keeps the card inside the viewport at the bottom when it has to go below", () => {
    expect(placeCard({ x: 500, y: 690 }, { w: 1000, h: 300 }, 232).y).toBe(300 - 232 - 12);
  });

  it("never returns a negative position, even for a tiny viewport", () => {
    const tiny = placeCard({ x: 50, y: 50 }, { w: 200, h: 200 }, 232);
    expect(tiny.x).toBeGreaterThanOrEqual(0);
    expect(tiny.y).toBeGreaterThanOrEqual(0);
  });
});

describe("smooth", () => {
  it("moves a fraction of the way", () => {
    expect(smooth(0, 10, 0.5)).toBe(5);
    expect(smooth(10, 0, 0.25)).toBe(7.5);
  });

  it("stays for factor 0 and jumps for factor 1", () => {
    expect(smooth(3, 9, 0)).toBe(3);
    expect(smooth(3, 9, 1)).toBe(9);
  });
});

describe("fitInside", () => {
  it("keeps the proportions and fits the long side", () => {
    expect(fitInside(640, 500, 224)).toEqual({ w: 224, h: 175 });
    expect(fitInside(375, 640, 224)).toEqual({ w: 131, h: 224 });
    expect(fitInside(640, 640, 224)).toEqual({ w: 224, h: 224 });
  });

  it("also scales small images up to the box", () => {
    expect(fitInside(100, 50, 200)).toEqual({ w: 200, h: 100 });
  });
});

describe("motionFor", () => {
  it("lets every pizza spin like a turntable", () => {
    for (const item of menu.pizzas) expect(motionFor(item.id)).toBe("turntable");
  });

  it("lets the dishes photographed from above spin", () => {
    for (const id of ["bruschetta", "arancini", "caprese", "garlic-bread", "nutella-calzone"]) expect(motionFor(id)).toBe("turntable");
  });

  it("only lets the glasses and the dishes photographed from the side bob", () => {
    const floating = menuCategoryIds.flatMap((category) => menu[category].map((item) => item.id)).filter((id) => motionFor(id) === "float");
    expect(floating.sort()).toEqual(["doogh", "espresso", "lemonade", "panna-cotta", "sparkling-water", "tiramisu"]);
  });
});

describe("layerGap", () => {
  it("gives the tall arancini more thickness than a flat dish", () => {
    expect(layerGap("margherita")).toBe(1.5);
    expect(layerGap("arancini")).toBeGreaterThan(layerGap("margherita"));
  });
});
