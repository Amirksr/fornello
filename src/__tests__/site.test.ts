import { orderLinks } from "@/lib/order";
import { site } from "@/lib/site";

const digits = site.phone.replace(/\D/g, "");

describe("site", () => {
  it("has either no phone number or one with a plausible number of digits (E.164: 8 to 15)", () => {
    if (site.phone === "") return;
    expect(site.phone).toMatch(/^\+?[\d\s-]+$/);
    expect(digits.length).toBeGreaterThanOrEqual(8);
    expect(digits.length).toBeLessThanOrEqual(15);
  });

  it("is complete when it is an Iranian number (98 and 10 digits, a mobile starts with 9)", () => {
    if (!digits.startsWith("98")) return;
    expect(digits).toHaveLength(12);
    expect(digits.slice(2, 3)).toMatch(/[1-9]/);
  });

  it("turns the configured number into a call link and a WhatsApp chat", () => {
    const links = orderLinks("x", site.phone, "https://site.test");
    expect(links.call).toBe(digits ? `tel:+${digits}` : null);
    expect(links.whatsapp).toBe(`https://wa.me/${digits}?text=x`);
  });
});
