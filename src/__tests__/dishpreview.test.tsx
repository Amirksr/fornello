import { act, fireEvent, render } from "@testing-library/react";
import { DishPreview } from "@/components/DishPreview";
import { MenuPage } from "@/components/MenuPage";
import type { Cutout } from "@/lib/float";
import { menu, menuCategoryIds } from "@/lib/menu";

const cutouts: Record<string, Cutout> = {
  margherita: { src: "/menu/cutout/margherita.webp", w: 640, h: 640 },
  doogh: { src: "/menu/cutout/doogh.webp", w: 375, h: 640 },
  bruschetta: { src: "/menu/cutout/bruschetta.webp", w: 640, h: 640 },
  arancini: { src: "/menu/cutout/arancini.webp", w: 640, h: 640 },
  tiramisu: { src: "/menu/cutout/tiramisu.webp", w: 640, h: 575 },
};

function setup({ fine = true, reduced = false } = {}) {
  window.matchMedia = jest.fn((query: string) => ({ matches: query.includes("hover") ? fine : reduced })) as unknown as typeof window.matchMedia;
  const view = render(
    <>
      <ul>
        <li data-dish="margherita">
          <button>Margherita</button>
        </li>
        <li data-dish="doogh">
          <span>Doogh</span>
        </li>
        <li data-dish="bruschetta">
          <span>Bruschetta</span>
        </li>
        <li data-dish="arancini">
          <span>Arancini</span>
        </li>
        <li data-dish="tiramisu">
          <span>Tiramisu</span>
        </li>
        <li data-dish="espresso">
          <span>Espresso (no cutout)</span>
        </li>
      </ul>
      <p id="outside">outside</p>
      <DishPreview cutouts={cutouts} />
    </>,
  );
  const q = (selector: string) => view.container.querySelector(selector) as HTMLElement;
  const move = (target: Element, x: number, y: number, pointerType?: string) =>
    act(() => {
      const event = new MouseEvent("pointermove", { bubbles: true, clientX: x, clientY: y });
      if (pointerType) Object.defineProperty(event, "pointerType", { value: pointerType });
      target.dispatchEvent(event);
    });
  const wait = (ms: number) =>
    act(() => {
      jest.advanceTimersByTime(ms);
    });
  const shown = () => q(".dish-float")?.getAttribute("data-show");
  return { ...view, q, move, wait, shown };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("DishPreview", () => {
  it("renders nothing without a fine hovering pointer (touch screens)", () => {
    expect(setup({ fine: false }).q(".dish-float")).toBeNull();
  });

  it("is hidden until a dish is hovered, and hidden from assistive technology", () => {
    const { q, shown } = setup();
    expect(shown()).toBe("false");
    expect(q(".dish-float")).toHaveAttribute("aria-hidden", "true");
  });

  it("floats above the pointer without any frame, and the images are decorative", () => {
    const { q, move, shown } = setup();
    move(q("[data-dish=margherita]"), 300, 400);
    expect(shown()).toBe("true");
    expect(q(".dish-float").style.transform).toBe("translate3d(180.0px, 116.0px, 0)"); // centred on x 300, 44 px above y 400
    for (const img of Array.from(q(".dish-float").querySelectorAll("img"))) expect(img).toHaveAttribute("alt", "");
    expect(q(".dish-float-card").style.border).toBe(""); // no frame, no photo background
  });

  it("turns a pizza like a turntable: tipped plane, spinning stack of layers for the crust", () => {
    const { q, move } = setup();
    move(q("[data-dish=margherita]"), 300, 400);
    expect(q(".dish-float")).toHaveAttribute("data-motion", "turntable");
    expect(q(".d3-plane")).not.toBeNull();
    const layers = Array.from(q(".d3-spin").querySelectorAll("img"));
    expect(layers).toHaveLength(7);
    expect(layers.every((img) => img.getAttribute("src") === "/menu/cutout/margherita.webp")).toBe(true);
    expect(layers[0]).toHaveClass("d3-top");
    expect(layers[1]).toHaveClass("d3-under");
    expect(layers[0]!.style.transform).toBe("translateZ(0px)");
    expect(layers[3]!.style.transform).toBe("translateZ(-4.5px)"); // deeper layers sit lower
    expect(q(".d3-wave").style.width).toBe("224px");
  });

  it("only lets a glass bob up and down: no spin, no tilt, and it keeps its proportions", () => {
    const { q, move } = setup();
    move(q("[data-dish=doogh]"), 300, 400);
    expect(q(".dish-float")).toHaveAttribute("data-motion", "float");
    expect(q(".d3-bob").querySelectorAll("img")).toHaveLength(1);
    expect(q(".d3-bob").querySelector("img")).toHaveAttribute("src", "/menu/cutout/doogh.webp");
    expect([q(".d3-bob").style.width, q(".d3-bob").style.height]).toEqual(["131px", "224px"]);
    for (const turning of [".d3-plane", ".d3-spin", ".d3-wave"]) expect(q(turning)).toBeNull();
  });

  it("does the same for a dish photographed from the side, so it never shows upside down", () => {
    const { q, move } = setup();
    move(q("[data-dish=tiramisu]"), 300, 400);
    expect(q(".dish-float")).toHaveAttribute("data-motion", "float");
    expect(q(".d3-spin")).toBeNull();
    expect([q(".d3-bob").style.width, q(".d3-bob").style.height]).toEqual(["224px", "201px"]); // 640 x 575 kept in proportion
  });

  it("turns a plated dish like a pizza: the same tipped, spinning stack of layers", () => {
    const { q, move } = setup();
    move(q("[data-dish=bruschetta]"), 300, 400);
    expect(q(".dish-float")).toHaveAttribute("data-motion", "turntable");
    expect(q(".d3-plane")).not.toBeNull();
    expect(q(".d3-spin").querySelectorAll("img")).toHaveLength(7);
    expect([q(".d3-wave").style.width, q(".d3-wave").style.height]).toEqual(["224px", "224px"]);
  });

  it("gives a tall dish a thicker stack than a flat one", () => {
    const { q, move } = setup();
    move(q("[data-dish=margherita]"), 300, 400);
    const depth = () => parseFloat(Array.from(q(".d3-spin").querySelectorAll<HTMLElement>("img"))[6]!.style.transform.replace("translateZ(", ""));
    expect(depth()).toBeCloseTo(-9, 5);
    move(q("[data-dish=arancini]"), 300, 400);
    expect(depth()).toBeCloseTo(-16.8, 5);
  });

  it("goes below the pointer near the top of the window and stays inside it at the sides", () => {
    const { q, move } = setup();
    move(q("[data-dish=margherita]"), 1000, 100);
    expect(q(".dish-float").style.transform).toBe("translate3d(772.0px, 144.0px, 0)");
  });

  it("switches to another dish and restarts its motion", () => {
    const { q, move } = setup();
    move(q("[data-dish=margherita]"), 300, 400);
    const first = q(".dish-float-card");
    move(q("[data-dish=doogh] span"), 310, 440);
    expect(q(".dish-float")).toHaveAttribute("data-motion", "float");
    expect(q(".dish-float-card")).not.toBe(first); // a new card, so its pop-in and spin start again
  });

  it("hides shortly after the pointer leaves, not instantly, and a quick return keeps it", () => {
    const { q, move, wait, shown } = setup();
    move(q("[data-dish=margherita]"), 300, 400);
    move(q("#outside"), 300, 600);
    expect(shown()).toBe("true"); // still inside the short grace period
    wait(100);
    expect(shown()).toBe("false");
    move(q("[data-dish=margherita]"), 300, 400);
    move(q("#outside"), 300, 600);
    wait(40);
    move(q("[data-dish=doogh]"), 300, 450);
    wait(300);
    expect(shown()).toBe("true");
  });

  it("never shows for a dish without a cutout", () => {
    const { q, move, wait, shown } = setup();
    move(q("[data-dish=espresso]"), 300, 400);
    wait(100);
    expect(shown()).toBe("false");
  });

  it("ignores touch pointers", () => {
    const { q, move, shown } = setup();
    move(q("[data-dish=margherita]"), 300, 400, "touch");
    expect(shown()).toBe("false");
  });

  it("shows for keyboard focus and hides when the focus leaves", () => {
    const { q, wait, shown } = setup();
    act(() => q("[data-dish=margherita] button").focus());
    expect(shown()).toBe("true");
    act(() => q("[data-dish=margherita] button").blur());
    wait(100);
    expect(shown()).toBe("false");
  });

  it("is dismissed at once with Escape", () => {
    const { q, move, shown } = setup();
    move(q("[data-dish=margherita]"), 300, 400);
    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });
    expect(shown()).toBe("false");
  });

  it("still appears for reduced motion (the stylesheet stops the animation)", () => {
    const { q, move, shown } = setup({ reduced: true });
    move(q("[data-dish=margherita]"), 300, 400);
    expect(shown()).toBe("true");
    expect(q(".dish-float").style.transform).toBe("translate3d(180.0px, 116.0px, 0)");
  });

  it("stops listening when it is removed", () => {
    const { q, move, unmount } = setup();
    const target = q("[data-dish=margherita]");
    unmount();
    expect(() => move(target, 300, 400)).not.toThrow();
  });
});

describe("menu rows", () => {
  it("every dish row carries its id for the preview", () => {
    const { container } = render(<MenuPage locale="fa" />);
    const rows = Array.from(container.querySelectorAll("[data-dish]")).map((row) => row.getAttribute("data-dish"));
    expect(rows).toEqual(menuCategoryIds.flatMap((category) => menu[category].map((item) => item.id)));
    expect(rows).toHaveLength(17);
  });
});
