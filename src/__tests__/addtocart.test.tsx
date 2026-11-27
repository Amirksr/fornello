import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AddToCart } from "@/components/AddToCart";
import { CartProvider } from "@/components/CartProvider";
import { CART_KEY, MAX_QTY } from "@/lib/cart";
import { getDictionary } from "@/lib/dictionaries";
import * as fly from "@/lib/fly";
import type { Locale } from "@/lib/i18n";

jest.mock("@/lib/fly", () => ({ ...jest.requireActual("@/lib/fly"), flyToCart: jest.fn(() => Promise.resolve()) }));

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
  window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
});

function setup(locale: Locale = "en", images: Record<string, string> = {}) {
  const t = getDictionary(locale);
  const name = locale === "fa" ? "مارگاریتا" : "Margherita";
  render(
    <CartProvider locale={locale} copy={t.cart} images={images}>
      <AddToCart id="margherita" name={name} copy={t.cart} />
    </CartProvider>,
  );
  return { t, name, user: userEvent.setup() };
}

describe("AddToCart", () => {
  it("starts as a single add button", () => {
    setup();
    expect(screen.getByRole("button", { name: "Add Margherita to your order" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /One less/ })).toBeNull();
  });

  it("grows into a stepper after adding and keeps keyboard focus on the plus button", async () => {
    const { user } = setup();
    const plus = screen.getByRole("button", { name: "Add Margherita to your order" });
    plus.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "One less Margherita" })).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    const same = screen.getByRole("button", { name: "One more Margherita" });
    expect(same).toBe(plus); // the same element: the focus did not jump
    expect(same).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toEqual([{ id: "margherita", qty: 2 }]);
  });

  it("goes back to a single button when the quantity reaches zero", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Add Margherita to your order" }));
    await user.click(screen.getByRole("button", { name: "One less Margherita" }));
    expect(screen.getByRole("button", { name: "Add Margherita to your order" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /One less/ })).toBeNull();
  });

  it("disables plus at the maximum", () => {
    localStorage.setItem(CART_KEY, JSON.stringify([{ id: "margherita", qty: MAX_QTY }]));
    setup();
    expect(screen.getByRole("button", { name: "One more Margherita" })).toBeDisabled();
  });

  it("flies the dish photo to the cart button once per successful add", async () => {
    const { user } = setup("en", { margherita: "/menu/margherita.jpg" });
    await user.click(screen.getByRole("button", { name: "Add Margherita to your order" }));
    expect(fly.flyToCart).toHaveBeenCalledTimes(1);
    expect(fly.flyToCart).toHaveBeenCalledWith(expect.any(HTMLButtonElement), "/menu/margherita.jpg");
  });

  it("does not fly when the add is refused", async () => {
    localStorage.setItem(CART_KEY, JSON.stringify([{ id: "margherita", qty: MAX_QTY - 1 }]));
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "One more Margherita" }));
    await user.click(screen.getByRole("button", { name: "One more Margherita" })); // disabled now
    expect(fly.flyToCart).toHaveBeenCalledTimes(1);
  });

  it("uses Persian labels and digits", async () => {
    const { user } = setup("fa");
    await user.click(screen.getByRole("button", { name: "افزودن مارگاریتا به سفارش" }));
    expect(screen.getByText("۱")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "یکی کمتر مارگاریتا" })).toBeInTheDocument();
  });

  it("works without a provider (renders, does nothing)", async () => {
    const t = getDictionary("en");
    render(<AddToCart id="margherita" name="Margherita" copy={t.cart} />);
    await userEvent.click(screen.getByRole("button", { name: "Add Margherita to your order" }));
    expect(screen.queryByRole("button", { name: /One less/ })).toBeNull();
  });
});
