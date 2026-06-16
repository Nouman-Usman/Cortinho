import { describe, it, expect } from "vitest";

// ---- Acquisition Flow Tests ----

describe("Acquisition — method to transaction type mapping", () => {
  type AcquisitionMethod = "bought" | "pulled" | "trade" | "gift" | "other";

  function getTransactionType(method: AcquisitionMethod): "buy" | "trade" | null {
    switch (method) {
      case "bought":
      case "pulled":
      case "gift":
        return "buy";
      case "trade":
        return "trade";
      case "other":
        return null;
    }
  }

  it("should map 'bought' to a buy transaction", () => {
    expect(getTransactionType("bought")).toBe("buy");
  });

  it("should map 'pulled' to a buy transaction", () => {
    expect(getTransactionType("pulled")).toBe("buy");
  });

  it("should map 'gift' to a buy transaction with $0 price", () => {
    expect(getTransactionType("gift")).toBe("buy");
  });

  it("should map 'trade' to a trade transaction", () => {
    expect(getTransactionType("trade")).toBe("trade");
  });

  it("should return null for 'other' (no transaction created)", () => {
    expect(getTransactionType("other")).toBeNull();
  });
});

describe("Acquisition — pulled card notes generation", () => {
  function buildPulledNotes(productName: string, price: string, extraNotes: string): string {
    return [
      productName ? `Pulled from: ${productName}` : null,
      price ? `Pack/box cost: $${price}` : null,
      extraNotes || null,
    ]
      .filter(Boolean)
      .join(" · ");
  }

  it("should build full pulled notes with all fields", () => {
    const notes = buildPulledNotes("2021 Topps Chrome Hobby Box", "150.00", "Great pull!");
    expect(notes).toBe("Pulled from: 2021 Topps Chrome Hobby Box · Pack/box cost: $150.00 · Great pull!");
  });

  it("should build notes without price", () => {
    const notes = buildPulledNotes("2023 Prizm Blaster", "", "");
    expect(notes).toBe("Pulled from: 2023 Prizm Blaster");
  });

  it("should build notes without product name", () => {
    const notes = buildPulledNotes("", "25.00", "Lucky pull");
    expect(notes).toBe("Pack/box cost: $25.00 · Lucky pull");
  });

  it("should return empty string when all fields are empty", () => {
    const notes = buildPulledNotes("", "", "");
    expect(notes).toBe("");
  });
});

describe("Acquisition — trade notes generation", () => {
  function buildTradeNotes(tradedFor: string, extraNotes: string): string {
    return [
      tradedFor ? `Traded: ${tradedFor}` : null,
      extraNotes || null,
    ]
      .filter(Boolean)
      .join(" · ");
  }

  it("should include what was traded away", () => {
    const notes = buildTradeNotes("2020 Prizm Messi Silver", "Fair trade");
    expect(notes).toBe("Traded: 2020 Prizm Messi Silver · Fair trade");
  });

  it("should work with just the traded card", () => {
    const notes = buildTradeNotes("LeBron Rookie", "");
    expect(notes).toBe("Traded: LeBron Rookie");
  });

  it("should fall back to empty string when nothing provided", () => {
    const notes = buildTradeNotes("", "");
    expect(notes).toBe("");
  });
});

describe("Acquisition — purchase price from acquisition", () => {
  type AcquisitionMethod = "bought" | "pulled" | "trade" | "gift" | "other";

  function getPurchasePrice(method: AcquisitionMethod, acquisitionPrice: string): string | null {
    if (method === "bought" || method === "pulled") {
      return acquisitionPrice || null;
    }
    if (method === "gift") {
      return "0";
    }
    return null;
  }

  it("should use acquisition price for bought cards", () => {
    expect(getPurchasePrice("bought", "45.00")).toBe("45.00");
  });

  it("should use acquisition price for pulled cards (box cost)", () => {
    expect(getPurchasePrice("pulled", "150.00")).toBe("150.00");
  });

  it("should return $0 for gift cards", () => {
    expect(getPurchasePrice("gift", "")).toBe("0");
  });

  it("should return null for traded cards (no cash price)", () => {
    expect(getPurchasePrice("trade", "")).toBeNull();
  });

  it("should return null for other acquisition", () => {
    expect(getPurchasePrice("other", "")).toBeNull();
  });

  it("should return null when no price provided for bought", () => {
    expect(getPurchasePrice("bought", "")).toBeNull();
  });
});

// ---- Sell/Trade Flow Tests ----

describe("Sell/Trade — card status update", () => {
  type OutboundType = "sell" | "trade";

  function getNewStatus(type: OutboundType): "sold" | "traded" {
    return type === "sell" ? "sold" : "traded";
  }

  it("should mark card as sold on sell", () => {
    expect(getNewStatus("sell")).toBe("sold");
  });

  it("should mark card as traded on trade", () => {
    expect(getNewStatus("trade")).toBe("traded");
  });
});

describe("Sell/Trade — P&L calculation", () => {
  function calcPL(purchasePrice: number | null, salePrice: number): number {
    if (purchasePrice == null) return salePrice;
    return salePrice - purchasePrice;
  }

  it("should calculate profit correctly", () => {
    expect(calcPL(30, 75)).toBe(45);
  });

  it("should calculate loss correctly", () => {
    expect(calcPL(100, 60)).toBe(-40);
  });

  it("should return sale price when no purchase price", () => {
    expect(calcPL(null, 50)).toBe(50);
  });

  it("should return zero for break-even", () => {
    expect(calcPL(50, 50)).toBe(0);
  });
});

describe("Sell/Trade — trade notes generation", () => {
  function buildSellTradeNotes(type: "sell" | "trade", tradedFor: string, notes: string): string | null {
    if (type === "trade") {
      return [
        tradedFor ? `Traded for: ${tradedFor}` : null,
        notes || null,
      ].filter(Boolean).join(" · ") || null;
    }
    return notes || null;
  }

  it("should include what was received in a trade", () => {
    const notes = buildSellTradeNotes("trade", "2021 Prizm LeBron Silver", "Great deal");
    expect(notes).toBe("Traded for: 2021 Prizm LeBron Silver · Great deal");
  });

  it("should return just the extra notes for a sell", () => {
    const notes = buildSellTradeNotes("sell", "", "Sold via eBay auction");
    expect(notes).toBe("Sold via eBay auction");
  });

  it("should return null when no notes provided for sell", () => {
    const notes = buildSellTradeNotes("sell", "", "");
    expect(notes).toBeNull();
  });

  it("should return null when no notes provided for trade", () => {
    const notes = buildSellTradeNotes("trade", "", "");
    expect(notes).toBeNull();
  });
});

describe("Sell/Trade — inventory filtering", () => {
  const mockCards = [
    { id: 1, name: "Charizard", status: "collection" },
    { id: 2, name: "Messi", status: "for_sale" },
    { id: 3, name: "LeBron", status: "sold" },
    { id: 4, name: "Pikachu", status: "traded" },
    { id: 5, name: "Brady", status: "wishlist" },
    { id: 6, name: "Ronaldo", status: "collection" },
  ];

  it("should only show collection and for_sale cards as sellable", () => {
    const sellable = mockCards.filter((c) => c.status === "collection" || c.status === "for_sale");
    expect(sellable).toHaveLength(3);
    expect(sellable.map((c) => c.name)).toEqual(["Charizard", "Messi", "Ronaldo"]);
  });

  it("should exclude already sold/traded cards", () => {
    const sellable = mockCards.filter((c) => c.status === "collection" || c.status === "for_sale");
    const names = sellable.map((c) => c.name);
    expect(names).not.toContain("LeBron");
    expect(names).not.toContain("Pikachu");
  });

  it("should exclude wishlist cards", () => {
    const sellable = mockCards.filter((c) => c.status === "collection" || c.status === "for_sale");
    const names = sellable.map((c) => c.name);
    expect(names).not.toContain("Brady");
  });
});
