import { formatMessage } from "@/lib/format";

describe("formatMessage", () => {
  it("fills placeholders, including numbers and repeated ones", () => {
    expect(formatMessage("{name} x {count}, {name}", { name: "Doogh", count: 2 })).toBe("Doogh x 2, Doogh");
  });

  it("leaves unknown placeholders and text without placeholders untouched", () => {
    expect(formatMessage("Hello {who}", {})).toBe("Hello {who}");
    expect(formatMessage("plain", { a: 1 })).toBe("plain");
  });

  it("does not interpret the values", () => {
    expect(formatMessage("{a}", { a: "{b}" })).toBe("{b}");
  });
});
