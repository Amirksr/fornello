import {
  CART_KEY,
  MAX_QTY,
  cartCount,
  cartReducer,
  cartTotal,
  findMenuItem,
  lineTotal,
  parseCart,
  quantityOf,
  sanitizeCart,
  serializeCart,
  type CartLine,
} from "@/lib/cart";

const add = (state: CartLine[], id: string) => cartReducer(state, { type: "add", id });

describe("cartReducer", () => {
  it("adds a new item with quantity 1 and increments an existing one", () => {
    let state = add([], "margherita");
    expect(state).toEqual([{ id: "margherita", qty: 1 }]);
    state = add(state, "margherita");
    state = add(state, "doogh");
    expect(state).toEqual([{ id: "margherita", qty: 2 }, { id: "doogh", qty: 1 }]);
  });

  it("ignores unknown ids", () => {
    const state: CartLine[] = [{ id: "margherita", qty: 1 }];
    expect(add(state, "pasta")).toBe(state);
    expect(cartReducer(state, { type: "set", id: "pasta", qty: 3 })).toBe(state);
  });

  it("never goes above the maximum quantity", () => {
    let state: CartLine[] = [{ id: "doogh", qty: MAX_QTY - 1 }];
    state = add(state, "doogh");
    expect(quantityOf(state, "doogh")).toBe(MAX_QTY);
    expect(add(state, "doogh")).toBe(state);
    expect(quantityOf(cartReducer(state, { type: "set", id: "doogh", qty: 999 }), "doogh")).toBe(MAX_QTY);
  });

  it("sets a quantity, adds when missing and removes at zero or below", () => {
    let state = cartReducer([], { type: "set", id: "tiramisu", qty: 3 });
    expect(state).toEqual([{ id: "tiramisu", qty: 3 }]);
    state = cartReducer(state, { type: "set", id: "tiramisu", qty: 2.9 });
    expect(quantityOf(state, "tiramisu")).toBe(2);
    expect(cartReducer(state, { type: "set", id: "tiramisu", qty: 0 })).toEqual([]);
    expect(cartReducer(state, { type: "set", id: "tiramisu", qty: -4 })).toEqual([]);
  });

  it("ignores a quantity that is not a number", () => {
    const state: CartLine[] = [{ id: "doogh", qty: 2 }];
    expect(cartReducer(state, { type: "set", id: "doogh", qty: Number.NaN })).toBe(state);
    expect(cartReducer(state, { type: "set", id: "doogh", qty: Number.POSITIVE_INFINITY })).toBe(state);
  });

  it("removes an item, clears the cart and keeps the same array when nothing changes", () => {
    const state: CartLine[] = [{ id: "doogh", qty: 2 }, { id: "caprese", qty: 1 }];
    expect(cartReducer(state, { type: "remove", id: "doogh" })).toEqual([{ id: "caprese", qty: 1 }]);
    expect(cartReducer(state, { type: "remove", id: "lemonade" })).toBe(state);
    expect(cartReducer(state, { type: "clear" })).toEqual([]);
    const empty: CartLine[] = [];
    expect(cartReducer(empty, { type: "clear" })).toBe(empty);
  });

  it("does not mutate the previous state", () => {
    const state: CartLine[] = Object.freeze([Object.freeze({ id: "doogh", qty: 1 })]) as unknown as CartLine[];
    expect(() => cartReducer(cartReducer(state, { type: "add", id: "doogh" }), { type: "set", id: "caprese", qty: 2 })).not.toThrow();
    expect(state).toEqual([{ id: "doogh", qty: 1 }]);
  });
});

describe("sanitizeCart", () => {
  it("drops unknown ids and bad quantities, merges duplicates, caps and floors", () => {
    expect(
      sanitizeCart([
        { id: "margherita", qty: 2 },
        { id: "pasta", qty: 1 },
        { id: "margherita", qty: 3 },
        { id: "doogh", qty: 99 },
        { id: "caprese", qty: "2" },
        { id: "lemonade", qty: 0 },
        { id: "tiramisu", qty: 1.7 },
        { id: 5, qty: 1 },
        null,
        "x",
      ]),
    ).toEqual([
      { id: "margherita", qty: 5 },
      { id: "doogh", qty: MAX_QTY },
      { id: "caprese", qty: 2 },
      { id: "tiramisu", qty: 1 },
    ]);
  });

  it("returns an empty cart for anything that is not a list", () => {
    for (const value of [null, undefined, 3, "x", {}, true]) expect(sanitizeCart(value)).toEqual([]);
  });
});

describe("totals", () => {
  const lines: CartLine[] = [{ id: "margherita", qty: 2 }, { id: "doogh", qty: 1 }];

  it("counts items and adds up Toman from the menu prices", () => {
    expect(cartCount(lines)).toBe(3);
    expect(lineTotal(lines[0]!)).toBe(1_780_000);
    expect(cartTotal(lines)).toBe(1_970_000);
    expect(cartTotal([])).toBe(0);
  });

  it("treats unknown ids as free instead of failing", () => {
    expect(cartTotal([{ id: "pasta", qty: 4 }])).toBe(0);
  });

  it("finds menu items with their category", () => {
    expect(findMenuItem("tiramisu")?.category).toBe("desserts");
    expect(findMenuItem("nope")).toBeUndefined();
  });
});

describe("storage", () => {
  it("round-trips a cart", () => {
    const lines: CartLine[] = [{ id: "diavola", qty: 2 }, { id: "espresso", qty: 4 }];
    expect(parseCart(serializeCart(lines))).toEqual(lines);
  });

  it("survives corrupt, empty and wrongly shaped values", () => {
    expect(parseCart(null)).toEqual([]);
    expect(parseCart("")).toEqual([]);
    expect(parseCart("{not json")).toEqual([]);
    expect(parseCart('{"id":"margherita"}')).toEqual([]);
    expect(parseCart('[{"id":"margherita","qty":2},{"id":"hacked","qty":9}]')).toEqual([{ id: "margherita", qty: 2 }]);
  });

  it("uses a versioned key", () => {
    expect(CART_KEY).toMatch(/-v\d+$/);
  });
});
