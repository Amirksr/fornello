import { act, fireEvent, render } from "@testing-library/react";
import { CartProvider } from "@/components/CartProvider";
import { DishPreview } from "@/components/DishPreview";
import { MenuPage } from "@/components/MenuPage";
import { getDictionary } from "@/lib/dictionaries";
import { menu, menuCategoryIds } from "@/lib/menu";

const images = { margherita: "/menu/margherita.webp", doogh: "/menu/doogh.webp" };

function setup({ fine = true, reduced = false } = {}) {
  window.matchMedia = jest.fn((query: string) => ({ matches: query.includes("hover") ? fine : reduced })) as unknown as typeof window.matchMedia;
  const view = render(
    <CartProvider locale="en" copy={getDictionary("en").cart} images={images}>
      <ul>
        <li data-dish="margherita">
          <button>Margherita</button>
        </li>
        <li data-dish="doogh">
          <span>Doogh</span>
        </li>
        <li data-dish="tiramisu">
          <span>Tiramisu (no photo)</span>
        </li>
      </ul>
      <p id="outside">outside</p>
      <DishPreview />
    </CartProvider>,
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

  it("shows the photo of the hovered dish floating above the pointer", () => {
    const { q, move, shown } = setup();
    move(q("[data-dish=margherita]"), 300, 400);
    expect(shown()).toBe("true");
    const img = q(".dish-float img");
    expect(img).toHaveAttribute("src", "/_next/image?url=%2Fmenu%2Fmargherita.webp&w=640&q=75");
    expect(img).toHaveAttribute("alt", "");
    expect(q(".dish-float").style.transform).toBe("translate3d(184.0px, 124.0px, 0)"); // centred on x 300, 44 px above y 400
  });

  it("goes below the pointer near the top of the window and stays inside it at the sides", () => {
    const { q, move } = setup();
    move(q("[data-dish=margherita]"), 1000, 100);
    expect(q(".dish-float").style.transform).toBe("translate3d(780.0px, 144.0px, 0)");
  });

  it("switches photo when the pointer moves to another dish", () => {
    const { q, move } = setup();
    move(q("[data-dish=margherita]"), 300, 400);
    move(q("[data-dish=doogh] span"), 310, 440);
    expect(q(".dish-float img").getAttribute("src")).toContain("doogh.webp");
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

  it("never shows for a dish without a photo", () => {
    const { q, move, wait, shown } = setup();
    move(q("[data-dish=tiramisu]"), 300, 400);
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

  it("still appears for reduced motion, without any lean", () => {
    const { q, move, shown } = setup({ reduced: true });
    move(q("[data-dish=margherita]"), 300, 400);
    expect(shown()).toBe("true");
    expect(q(".dish-float-tilt").style.transform).toContain("rotateZ(0.0deg)");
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
