import { flyToCart, thumbUrl } from "@/lib/fly";

const rect = (left: number, top: number, size = 40) => ({ left, top, width: size, height: size, right: left + size, bottom: top + size, x: left, y: top, toJSON() {} }) as DOMRect;

function page() {
  document.body.innerHTML = '<button id="from">+</button><button data-cart-button>cart</button>';
  document.getElementById("from")!.getBoundingClientRect = () => rect(10, 400);
  document.querySelector("[data-cart-button]")!.getBoundingClientRect = () => rect(300, 10);
  return document.getElementById("from")!;
}

describe("flyToCart", () => {
  beforeEach(() => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
  });

  it("builds the optimised thumbnail url", () => {
    expect(thumbUrl("/menu/margherita.jpg")).toBe("/_next/image?url=%2Fmenu%2Fmargherita.jpg&w=96&q=75");
  });

  it("flies a dot to the cart button and removes it when it lands", async () => {
    const from = page();
    let finish: () => void = () => {};
    const animate = jest.fn(() => ({ finished: new Promise<void>((resolve) => (finish = resolve)) }));
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
    const done = flyToCart(from, "/menu/diavola.jpg");
    const dot = document.body.lastElementChild as HTMLElement;
    expect(dot).toHaveAttribute("aria-hidden", "true");
    expect(dot.style.position).toBe("fixed");
    expect(dot.style.backgroundImage).toContain(encodeURIComponent("/menu/diavola.jpg"));
    const frames = (animate.mock.calls[0] as unknown as [Keyframe[]])[0];
    expect(frames).toHaveLength(3);
    expect(frames[0]!.transform).toContain("translate(8px, 398px)"); // centre of the button (30, 420) minus half the dot (22)
    expect(frames[2]!.transform).toContain("translate(298px, 8px)"); // centre of the cart button
    finish();
    await done;
    expect(document.body.contains(dot)).toBe(false);
  });

  it("uses an accent dot when the dish has no photo", () => {
    const from = page();
    Element.prototype.animate = (() => ({ finished: Promise.resolve() })) as unknown as typeof Element.prototype.animate;
    void flyToCart(from);
    const dot = document.body.lastElementChild as HTMLElement;
    expect(dot.style.backgroundColor).toContain("var(--accent)");
    expect(dot.style.backgroundImage).toBe("");
  });

  it("does nothing for reduced motion, without a cart button or without the animations API", async () => {
    const from = page();
    const animate = jest.fn(() => ({ finished: Promise.resolve() }));
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    await flyToCart(from);
    expect(animate).not.toHaveBeenCalled();
    window.matchMedia = jest.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
    document.querySelector("[data-cart-button]")!.remove();
    await flyToCart(from);
    expect(animate).not.toHaveBeenCalled();
    page();
    // @ts-expect-error simulate a browser without Element.animate
    delete Element.prototype.animate;
    const before = document.body.children.length;
    await flyToCart(document.getElementById("from")!);
    expect(document.body.children.length).toBe(before);
  });
});
