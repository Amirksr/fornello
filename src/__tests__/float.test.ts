import { placeCard, smooth, tiltFrom } from "@/lib/float";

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

describe("tiltFrom", () => {
  it("is flat when nothing moves (and never -0)", () => {
    expect(tiltFrom(0, 0)).toEqual({ rotateZ: 0, rotateY: 0, rotateX: 0 });
  });

  it("leans in the direction of travel", () => {
    const right = tiltFrom(20, 0);
    expect(right.rotateZ).toBeGreaterThan(0);
    expect(right.rotateY).toBeGreaterThan(0);
    expect(tiltFrom(-20, 0).rotateZ).toBeLessThan(0);
    expect(tiltFrom(0, 20).rotateX).toBeLessThan(0); // moving down tips the top towards the viewer
    expect(tiltFrom(0, -20).rotateX).toBeGreaterThan(0);
  });

  it("is limited", () => {
    expect(tiltFrom(1000, -1000)).toEqual({ rotateZ: 10, rotateY: 10, rotateX: 10 });
    expect(tiltFrom(-1000, 1000, 6)).toEqual({ rotateZ: -6, rotateY: -6, rotateX: -6 });
  });
});
