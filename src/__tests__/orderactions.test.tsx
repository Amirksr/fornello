import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CartProvider } from "@/components/CartProvider";
import { OrderActions } from "@/components/OrderActions";
import { CART_KEY } from "@/lib/cart";
import { getDictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";

const mockSite = { phone: "" };
jest.mock("@/lib/site", () => ({ get site() { return mockSite; } }));

beforeEach(() => {
  localStorage.clear();
  mockSite.phone = "";
  // @ts-expect-error reset the optional Web Share API
  delete navigator.share;
  window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
});

function setup(locale: Locale = "en", saved: unknown = [{ id: "margherita", qty: 2 }, { id: "doogh", qty: 1 }]) {
  if (saved) localStorage.setItem(CART_KEY, JSON.stringify(saved));
  const user = userEvent.setup(); // installs a clipboard stub
  render(
    <CartProvider locale={locale} copy={getDictionary(locale).cart} images={{}}>
      <OrderActions />
    </CartProvider>,
  );
  return { user };
}

describe("OrderActions", () => {
  it("renders nothing for an empty cart", () => {
    setup("en", null);
    expect(screen.queryByText("Send your order")).toBeNull();
  });

  it("copies the order text and confirms", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Copy order" }));
    expect(await navigator.clipboard.readText()).toContain("2 × Margherita — 1,780,000");
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Copied");
  });

  it("goes back to the copy label after a moment", async () => {
    jest.useFakeTimers();
    try {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      localStorage.setItem(CART_KEY, JSON.stringify([{ id: "doogh", qty: 1 }]));
      render(
        <CartProvider locale="en" copy={getDictionary("en").cart} images={{}}>
          <OrderActions />
        </CartProvider>,
      );
      await user.click(screen.getByRole("button", { name: "Copy order" }));
      expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument(); // the copy is asynchronous
      act(() => {
        jest.advanceTimersByTime(2500);
      });
      expect(screen.getByRole("button", { name: "Copy order" })).toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  it("offers share only where the Web Share API exists, and shares the text", async () => {
    const { user } = setup();
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
    const share = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    const again = render(
      <CartProvider locale="en" copy={getDictionary("en").cart} images={{}}>
        <OrderActions />
      </CartProvider>,
    );
    await user.click(again.getAllByRole("button", { name: "Share" })[0]!);
    expect(share).toHaveBeenCalledWith({ text: expect.stringContaining("Total: 1,970,000 Toman") });
  });

  it("links to WhatsApp and Telegram in a new tab without leaking the opener", () => {
    setup();
    const whatsapp = screen.getByRole("link", { name: "WhatsApp" });
    expect(whatsapp.getAttribute("href")).toContain("https://wa.me/?text=");
    expect(whatsapp).toHaveAttribute("target", "_blank");
    expect(whatsapp).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "Telegram" }).getAttribute("href")).toContain("https://t.me/share/url?url=");
  });

  it("shows a call button only when a phone number is configured", () => {
    setup();
    expect(screen.queryByRole("link", { name: "Call to order" })).toBeNull();
  });

  it("shows the call button and targets the restaurant when a number is set", () => {
    mockSite.phone = "+98 912 123 4567";
    setup();
    expect(screen.getByRole("link", { name: "Call to order" })).toHaveAttribute("href", "tel:+989121234567");
    expect(screen.getByRole("link", { name: "WhatsApp" }).getAttribute("href")).toContain("https://wa.me/989121234567?text=");
  });

  it("is in Persian for the Persian page and says there is no online payment", () => {
    setup("fa");
    expect(screen.getByRole("button", { name: "کپی سفارش" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "واتساپ" })).toBeInTheDocument();
    expect(screen.getByText(/هنوز پرداخت آنلاین وجود ندارد/)).toBeInTheDocument();
  });
});
