import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CartButton } from "@/components/CartButton";
import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider, useCart } from "@/components/CartProvider";
import { CART_KEY, MAX_QTY } from "@/lib/cart";
import { getDictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";

beforeAll(() => {
  // jsdom has no modal dialog support
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

beforeEach(() => {
  localStorage.clear();
  window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia; // reduced motion: no count-up
});

function Controls() {
  const cart = useCart();
  return (
    <>
      <button onClick={() => cart.add("margherita")}>add-margherita</button>
      <button onClick={() => cart.add("doogh")}>add-doogh</button>
      <pre data-testid="state">{JSON.stringify(cart.lines)}</pre>
    </>
  );
}

function setup(locale: Locale = "en") {
  const t = getDictionary(locale);
  const view = render(
    <CartProvider locale={locale} copy={t.cart} images={{}}>
      <CartButton label={t.cart.open} locale={locale} />
      <Controls />
      <CartDrawer />
    </CartProvider>,
  );
  const lines = () => JSON.parse(screen.getByTestId("state").textContent!) as { id: string; qty: number }[];
  const dialog = () => view.container.querySelector("dialog") as HTMLDialogElement;
  return { ...view, t, lines, dialog, user: userEvent.setup() };
}

describe("CartProvider", () => {
  it("starts empty, adds items and saves the cart", async () => {
    const { user, lines } = setup();
    expect(lines()).toEqual([]);
    await user.click(screen.getByText("add-margherita"));
    await user.click(screen.getByText("add-margherita"));
    await user.click(screen.getByText("add-doogh"));
    expect(lines()).toEqual([{ id: "margherita", qty: 2 }, { id: "doogh", qty: 1 }]);
    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toEqual(lines());
  });

  it("restores the saved cart and cleans it", () => {
    localStorage.setItem(CART_KEY, JSON.stringify([{ id: "diavola", qty: 2 }, { id: "hacked", qty: 9 }]));
    const { lines } = setup();
    expect(lines()).toEqual([{ id: "diavola", qty: 2 }]);
  });

  it("ignores corrupt storage", () => {
    localStorage.setItem(CART_KEY, "{not json");
    expect(setup().lines()).toEqual([]);
  });

  it("follows changes made in another tab", () => {
    const { lines } = setup();
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: CART_KEY, newValue: JSON.stringify([{ id: "espresso", qty: 3 }]) }));
    });
    expect(lines()).toEqual([{ id: "espresso", qty: 3 }]);
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "other", newValue: "[]" }));
    });
    expect(lines()).toEqual([{ id: "espresso", qty: 3 }]);
  });

  it("announces what happened for screen readers", async () => {
    const { user } = setup();
    await user.click(screen.getByText("add-margherita"));
    expect(screen.getByRole("status")).toHaveTextContent("Margherita added. 1 in your order.");
  });

  it("says so and keeps the cart when the maximum is reached", async () => {
    localStorage.setItem(CART_KEY, JSON.stringify([{ id: "doogh", qty: MAX_QTY }]));
    const { user, lines } = setup();
    await user.click(screen.getByText("add-doogh"));
    expect(lines()).toEqual([{ id: "doogh", qty: MAX_QTY }]);
    expect(screen.getByRole("status")).toHaveTextContent(`up to ${MAX_QTY}`);
  });

  it("announces in Persian with Persian digits", async () => {
    const { user } = setup("fa");
    await user.click(screen.getByText("add-margherita"));
    expect(screen.getByRole("status")).toHaveTextContent("مارگاریتا اضافه شد. ۱ مورد در سفارش شماست.");
  });

  it("is harmless without a provider", () => {
    render(<CartButton label="Open your order" locale="en" />);
    expect(screen.getByRole("button", { name: "Open your order" })).toBeInTheDocument();
  });
});

describe("CartButton", () => {
  it("shows no badge when empty and a count with the right digits once there are items", async () => {
    const { user } = setup("fa");
    expect(screen.getByRole("button", { name: "باز کردن سفارش" })).toBeInTheDocument();
    await user.click(screen.getByText("add-margherita"));
    expect(screen.getByRole("button", { name: "باز کردن سفارش (۱)" })).toBeInTheDocument();
  });

  it("opens the order panel", async () => {
    const { user, dialog } = setup();
    expect(dialog()).not.toHaveAttribute("open");
    await user.click(screen.getByRole("button", { name: "Open your order" }));
    expect(dialog()).toHaveAttribute("open");
  });
});

describe("CartDrawer", () => {
  it("shows an empty state", async () => {
    const { user, dialog } = setup();
    await user.click(screen.getByRole("button", { name: "Open your order" }));
    expect(dialog()).toHaveTextContent("Your order is empty.");
    expect(screen.queryByTestId("cart-total")).toBeNull();
  });

  it("lists dishes with price, quantity, line total and the total in Toman", async () => {
    const { user, dialog } = setup();
    await user.click(screen.getByText("add-margherita"));
    await user.click(screen.getByText("add-margherita"));
    await user.click(screen.getByRole("button", { name: "Open your order (2)" }));
    expect(dialog()).toHaveTextContent("Margherita");
    expect(dialog()).toHaveTextContent("890,000");
    expect(dialog()).toHaveTextContent("1,780,000");
    expect(screen.getByTestId("cart-total")).toHaveTextContent("1,780,000 Toman");
    expect(dialog()).toHaveTextContent("2 items");
  });

  it("changes quantities with accessible steppers and removes at zero", async () => {
    const { user, lines } = setup();
    await user.click(screen.getByText("add-margherita"));
    await user.click(screen.getByRole("button", { name: "Open your order (1)" }));
    await user.click(screen.getByRole("button", { name: "One more Margherita" }));
    expect(lines()).toEqual([{ id: "margherita", qty: 2 }]);
    await user.click(screen.getByRole("button", { name: "One less Margherita" }));
    await user.click(screen.getByRole("button", { name: "One less Margherita" }));
    expect(lines()).toEqual([]);
    expect(screen.getByText("Your order is empty.")).toBeInTheDocument();
  });

  it("disables the plus button at the maximum", async () => {
    localStorage.setItem(CART_KEY, JSON.stringify([{ id: "doogh", qty: MAX_QTY }]));
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /Open your order/ }));
    expect(screen.getByRole("button", { name: "One more Doogh" })).toBeDisabled();
  });

  it("removes one dish and clears everything", async () => {
    const { user, lines } = setup();
    await user.click(screen.getByText("add-margherita"));
    await user.click(screen.getByText("add-doogh"));
    await user.click(screen.getByRole("button", { name: /Open your order/ }));
    await user.click(screen.getByRole("button", { name: "Remove Margherita" }));
    expect(lines()).toEqual([{ id: "doogh", qty: 1 }]);
    await user.click(screen.getByRole("button", { name: "Clear order" }));
    expect(lines()).toEqual([]);
  });

  it("closes with the close button, the keep browsing button, a backdrop click and Esc (native close)", async () => {
    const { user, dialog } = setup();
    const open = () => user.click(screen.getByRole("button", { name: /Open your order/ }));
    await open();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(dialog()).not.toHaveAttribute("open");
    await open();
    await user.click(screen.getByRole("button", { name: "Keep browsing" }));
    expect(dialog()).not.toHaveAttribute("open");
    await open();
    fireEvent.click(dialog());
    expect(dialog()).not.toHaveAttribute("open");
    await open();
    act(() => {
      dialog().removeAttribute("open");
      dialog().dispatchEvent(new Event("close")); // what the browser does on Esc
    });
    await open();
    expect(dialog()).toHaveAttribute("open");
  });

  it("renders in Persian with Persian digits and prices", async () => {
    const { user, dialog } = setup("fa");
    await user.click(screen.getByText("add-margherita"));
    await user.click(screen.getByRole("button", { name: /باز کردن سفارش/ }));
    expect(dialog()).toHaveTextContent("سفارش شما");
    expect(dialog()).toHaveTextContent("مارگاریتا");
    expect(dialog()).toHaveTextContent("۸۹۰٬۰۰۰");
    expect(screen.getByTestId("cart-total")).toHaveTextContent("۸۹۰٬۰۰۰ تومان");
    expect(screen.getByRole("button", { name: "یکی بیشتر مارگاریتا" })).toBeInTheDocument();
  });

  it("uses a category icon when a dish has no photo", async () => {
    const { user, dialog } = setup();
    await user.click(screen.getByText("add-doogh"));
    await user.click(screen.getByRole("button", { name: /Open your order/ }));
    expect(dialog().querySelector(".item-glyph svg")).not.toBeNull();
    expect(dialog().querySelector("img")).toBeNull();
  });
});
