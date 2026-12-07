import { getDictionary } from "@/lib/dictionaries";
import { buildOrderMessage, copyText, orderLinks } from "@/lib/order";

const lines = [{ id: "margherita", qty: 2 }, { id: "doogh", qty: 1 }];

describe("buildOrderMessage", () => {
  it("writes the order in English", () => {
    expect(buildOrderMessage(lines, "en", getDictionary("en").cart)).toBe(
      ["Fornello order", "", "2 × Margherita — 1,780,000", "1 × Doogh — 190,000", "", "Total: 1,970,000 Toman"].join("\n"),
    );
  });

  it("writes the order in Persian with Persian digits", () => {
    expect(buildOrderMessage(lines, "fa", getDictionary("fa").cart)).toBe(
      ["سفارش فورنلو", "", "۲ × مارگاریتا — ۱٬۷۸۰٬۰۰۰", "۱ × دوغ — ۱۹۰٬۰۰۰", "", "جمع کل: ۱٬۹۷۰٬۰۰۰ تومان"].join("\n"),
    );
  });

  it("is empty for an empty cart and skips unknown items", () => {
    const copy = getDictionary("en").cart;
    expect(buildOrderMessage([], "en", copy)).toBe("");
    expect(buildOrderMessage([{ id: "pasta", qty: 3 }], "en", copy)).toBe("");
    expect(buildOrderMessage([{ id: "pasta", qty: 3 }, { id: "doogh", qty: 1 }], "en", copy)).toContain("1 × Doogh");
    expect(buildOrderMessage([{ id: "pasta", qty: 3 }, { id: "doogh", qty: 1 }], "en", copy)).not.toContain("pasta");
  });
});

describe("orderLinks", () => {
  it("encodes the message for WhatsApp and Telegram", () => {
    const links = orderLinks("2 × Margherita\nTotal", "", "https://site.test/en/menu");
    expect(links.whatsapp).toBe("https://wa.me/?text=2%20%C3%97%20Margherita%0ATotal");
    expect(links.telegram).toBe("https://t.me/share/url?url=https%3A%2F%2Fsite.test%2Fen%2Fmenu&text=2%20%C3%97%20Margherita%0ATotal");
  });

  it("targets the restaurant when a phone number is set and cleans it", () => {
    const links = orderLinks("x", "+98 (912) 123-4567", "https://site.test/fa/menu");
    expect(links.whatsapp).toBe("https://wa.me/989121234567?text=x");
    expect(links.call).toBe("tel:+989121234567");
  });

  it("makes no call link without a number", () => {
    expect(orderLinks("x", "", "https://site.test").call).toBeNull();
    expect(orderLinks("x", "  -  ", "https://site.test").call).toBeNull();
  });

  it("encodes Persian text", () => {
    expect(orderLinks("مارگاریتا", "", "https://site.test").whatsapp).toContain(encodeURIComponent("مارگاریتا"));
  });
});

describe("copyText", () => {
  afterEach(() => {
    // @ts-expect-error remove the stub between tests
    delete navigator.clipboard;
    // @ts-expect-error jsdom does not define execCommand
    delete document.execCommand;
  });

  it("uses the Clipboard API", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    expect(await copyText("hello")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("hello");
  });

  it("falls back to a hidden textarea when the API fails", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: jest.fn().mockRejectedValue(new Error("denied")) } });
    document.execCommand = jest.fn(() => true);
    expect(await copyText("hello")).toBe(true);
    expect(document.execCommand).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBeNull(); // cleaned up
  });

  it("resolves false when everything fails", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: jest.fn().mockRejectedValue(new Error("denied")) } });
    document.execCommand = jest.fn(() => false);
    expect(await copyText("hello")).toBe(false);
  });
});
