import { describe, it, expect } from "vitest";
import {
  CARD_CATEGORIES,
  CARD_CONDITIONS,
  CARD_STATUSES,
  GRADE_COMPANIES,
  PLATFORMS,
} from "../shared/types";

describe("Shared Types - CARD_CATEGORIES", () => {
  it("should include all required categories", () => {
    const values = CARD_CATEGORIES.map((c) => c.value);
    expect(values).toContain("pokemon");
    expect(values).toContain("soccer");
    expect(values).toContain("basketball");
    expect(values).toContain("football");
    expect(values).toContain("other");
  });

  it("should have emoji for each category", () => {
    for (const cat of CARD_CATEGORIES) {
      expect(cat.emoji).toBeTruthy();
      expect(cat.label).toBeTruthy();
    }
  });
});

describe("Shared Types - CARD_CONDITIONS", () => {
  it("should include gem_mint and near_mint", () => {
    const values = CARD_CONDITIONS.map((c) => c.value);
    expect(values).toContain("gem_mint");
    expect(values).toContain("near_mint");
    expect(values).toContain("mint");
    expect(values).toContain("raw");
  });

  it("should have labels for each condition", () => {
    for (const cond of CARD_CONDITIONS) {
      expect(cond.label).toBeTruthy();
    }
  });
});

describe("Shared Types - CARD_STATUSES", () => {
  it("should include all status values", () => {
    const values = CARD_STATUSES.map((s) => s.value);
    expect(values).toContain("collection");
    expect(values).toContain("wishlist");
    expect(values).toContain("for_sale");
    expect(values).toContain("sold");
    expect(values).toContain("traded");
  });
});

describe("Shared Types - GRADE_COMPANIES", () => {
  it("should include major grading companies", () => {
    expect(GRADE_COMPANIES).toContain("PSA");
    expect(GRADE_COMPANIES).toContain("BGS");
    expect(GRADE_COMPANIES).toContain("CGC");
  });
});

describe("Shared Types - PLATFORMS", () => {
  it("should include major trading platforms", () => {
    expect(PLATFORMS).toContain("eBay");
    expect(PLATFORMS).toContain("COMC");
    expect(PLATFORMS).toContain("Whatnot");
  });
});

describe("Card value calculations", () => {
  it("should correctly calculate profit/loss", () => {
    const purchasePrice = 50;
    const currentValue = 75;
    const pl = currentValue - purchasePrice;
    const plPct = ((pl / purchasePrice) * 100).toFixed(1);
    expect(pl).toBe(25);
    expect(plPct).toBe("50.0");
  });

  it("should handle zero purchase price for P&L", () => {
    const purchasePrice = 0;
    const currentValue = 100;
    const plPct = purchasePrice > 0 ? ((currentValue - purchasePrice) / purchasePrice * 100).toFixed(1) : null;
    expect(plPct).toBeNull();
  });

  it("should handle negative P&L", () => {
    const purchasePrice = 100;
    const currentValue = 60;
    const pl = currentValue - purchasePrice;
    expect(pl).toBe(-40);
    expect(pl < 0).toBe(true);
  });
});

describe("Card filtering logic", () => {
  const mockCards = [
    { id: 1, category: "pokemon", status: "collection", name: "Charizard", player: null },
    { id: 2, category: "soccer", status: "wishlist", name: "Messi Chrome", player: "Lionel Messi" },
    { id: 3, category: "basketball", status: "collection", name: "LeBron Topps", player: "LeBron James" },
    { id: 4, category: "football", status: "for_sale", name: "Brady Auto", player: "Tom Brady" },
  ];

  it("should filter by category", () => {
    const pokemonCards = mockCards.filter((c) => c.category === "pokemon");
    expect(pokemonCards).toHaveLength(1);
    expect(pokemonCards[0].name).toBe("Charizard");
  });

  it("should filter by status", () => {
    const collectionCards = mockCards.filter((c) => c.status === "collection");
    expect(collectionCards).toHaveLength(2);
  });

  it("should search by name", () => {
    const term = "messi";
    const results = mockCards.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (c.player?.toLowerCase().includes(term) ?? false)
    );
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe(2);
  });

  it("should return all cards when no filter applied", () => {
    expect(mockCards).toHaveLength(4);
  });
});
