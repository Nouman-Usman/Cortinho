import { describe, it, expect } from "vitest";

// ---- CSV Import Logic Tests ----

describe("CSV Import — column auto-mapping", () => {
  function normalize(s: string) {
    return s.toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  const fieldAliases: Record<string, string[]> = {
    name: ["name", "cardname", "card", "title"],
    category: ["category", "type", "sport", "game"],
    player: ["player", "character", "athlete", "playername"],
    team: ["team", "club", "franchise"],
    year: ["year", "season", "releaseyear"],
    setName: ["setname", "set", "series", "product"],
    cardNumber: ["cardnumber", "number", "num", "cardnum"],
    parallel: ["parallel", "variant", "refractor", "color"],
    serialNumber: ["serialnumber", "serial", "numbered", "print"],
    condition: ["condition", "grade", "cond"],
    purchasePrice: ["purchaseprice", "buyprice", "paid", "cost", "price"],
    currentValue: ["currentvalue", "value", "worth", "fmv", "marketvalue"],
    purchaseDate: ["purchasedate", "buydate", "acquired", "date"],
    status: ["status", "location", "where"],
    isRookie: ["isrookie", "rookie", "rc"],
    isAutograph: ["isautograph", "autograph", "auto", "signed"],
    isPatch: ["ispatch", "patch", "relic", "memorabilia"],
    isGraded: ["isgraded", "graded", "slabbed"],
    gradeCompany: ["gradecompany", "gradingcompany", "grader"],
    gradeValue: ["gradevalue", "gradenum", "gradescore"],
    notes: ["notes", "comments", "description", "memo"],
  };

  function autoMap(headers: string[]): Record<string, string> {
    const mapping: Record<string, string> = {};
    for (const header of headers) {
      const norm = normalize(header);
      let matched = false;
      for (const [field, aliases] of Object.entries(fieldAliases)) {
        if (aliases.includes(norm)) {
          mapping[header] = field;
          matched = true;
          break;
        }
      }
      if (!matched) mapping[header] = "skip";
    }
    return mapping;
  }

  it("should auto-map standard column names", () => {
    const headers = ["name", "category", "player", "team", "year", "setName", "condition"];
    const mapping = autoMap(headers);
    expect(mapping["name"]).toBe("name");
    expect(mapping["category"]).toBe("category");
    expect(mapping["player"]).toBe("player");
    expect(mapping["team"]).toBe("team");
    expect(mapping["year"]).toBe("year");
    expect(mapping["setName"]).toBe("setName");
    expect(mapping["condition"]).toBe("condition");
  });

  it("should auto-map alias column names", () => {
    const headers = ["Card Name", "Sport", "Athlete", "Club", "Set", "Cost", "Value"];
    const mapping = autoMap(headers);
    expect(mapping["Card Name"]).toBe("name");
    expect(mapping["Sport"]).toBe("category");
    expect(mapping["Athlete"]).toBe("player");
    expect(mapping["Club"]).toBe("team");
    expect(mapping["Set"]).toBe("setName");
    expect(mapping["Cost"]).toBe("purchasePrice");
    expect(mapping["Value"]).toBe("currentValue");
  });

  it("should skip unrecognized columns", () => {
    const headers = ["foo", "bar", "baz"];
    const mapping = autoMap(headers);
    expect(mapping["foo"]).toBe("skip");
    expect(mapping["bar"]).toBe("skip");
    expect(mapping["baz"]).toBe("skip");
  });

  it("should map boolean-like columns", () => {
    const headers = ["rookie", "auto", "patch", "graded"];
    const mapping = autoMap(headers);
    expect(mapping["rookie"]).toBe("isRookie");
    expect(mapping["auto"]).toBe("isAutograph");
    expect(mapping["patch"]).toBe("isPatch");
    expect(mapping["graded"]).toBe("isGraded");
  });
});

describe("CSV Import — boolean parsing", () => {
  function parseBool(val: any): boolean {
    if (typeof val === "boolean") return val;
    if (typeof val === "string") return ["true", "yes", "1", "y"].includes(val.toLowerCase());
    return false;
  }

  it("should parse truthy string values", () => {
    expect(parseBool("true")).toBe(true);
    expect(parseBool("yes")).toBe(true);
    expect(parseBool("1")).toBe(true);
    expect(parseBool("y")).toBe(true);
    expect(parseBool("TRUE")).toBe(true);
    expect(parseBool("YES")).toBe(true);
  });

  it("should parse falsy string values", () => {
    expect(parseBool("false")).toBe(false);
    expect(parseBool("no")).toBe(false);
    expect(parseBool("0")).toBe(false);
    expect(parseBool("")).toBe(false);
  });

  it("should handle boolean inputs directly", () => {
    expect(parseBool(true)).toBe(true);
    expect(parseBool(false)).toBe(false);
  });

  it("should return false for null/undefined", () => {
    expect(parseBool(null)).toBe(false);
    expect(parseBool(undefined)).toBe(false);
  });
});

describe("CSV Import — row validation", () => {
  it("should filter out rows without a name", () => {
    const rows = [
      { name: "Charizard", category: "pokemon" },
      { name: "", category: "soccer" },
      { name: "Messi", category: "soccer" },
      { category: "basketball" },
    ];
    const validRows = rows.filter((r) => r.name);
    expect(validRows).toHaveLength(2);
    expect(validRows[0].name).toBe("Charizard");
    expect(validRows[1].name).toBe("Messi");
  });

  it("should normalize category values", () => {
    const validCats = ["pokemon", "soccer", "basketball", "football", "other"];
    const normalize = (cat: string | undefined) =>
      validCats.includes(cat?.toLowerCase() ?? "") ? cat!.toLowerCase() : "other";

    expect(normalize("Pokemon")).toBe("pokemon");
    expect(normalize("SOCCER")).toBe("soccer");
    expect(normalize("Basketball")).toBe("basketball");
    expect(normalize("Baseball")).toBe("other");
    expect(normalize(undefined)).toBe("other");
  });

  it("should normalize status values", () => {
    const validStatuses = ["collection", "wishlist", "for_sale", "sold", "traded"];
    const normalize = (status: string | undefined) =>
      validStatuses.includes(status?.toLowerCase() ?? "") ? status!.toLowerCase() : "collection";

    expect(normalize("collection")).toBe("collection");
    expect(normalize("Wishlist")).toBe("wishlist");
    expect(normalize("invalid")).toBe("collection");
    expect(normalize(undefined)).toBe("collection");
  });
});

// ---- Price History Tests ----

describe("Price History — calculations", () => {
  it("should detect value change between old and new price", () => {
    const oldValue = 50.0;
    const newValue = 75.0;
    const hasChanged = newValue > 0 && newValue !== oldValue;
    expect(hasChanged).toBe(true);
  });

  it("should not log history when value is zero", () => {
    const newValue = 0;
    const shouldLog = newValue > 0;
    expect(shouldLog).toBe(false);
  });

  it("should not log history when value is unchanged", () => {
    const oldValue = 100.0;
    const newValue = 100.0;
    const hasChanged = newValue > 0 && newValue !== oldValue;
    expect(hasChanged).toBe(false);
  });

  it("should calculate price trend from history", () => {
    const history = [
      { value: "50.00", recordedAt: new Date("2024-01-01") },
      { value: "75.00", recordedAt: new Date("2024-06-01") },
      { value: "100.00", recordedAt: new Date("2025-01-01") },
    ];

    const values = history.map((h) => parseFloat(h.value));
    const first = values[0];
    const last = values[values.length - 1];
    const change = last - first;
    const changePct = ((change / first) * 100).toFixed(1);

    expect(change).toBe(50);
    expect(changePct).toBe("100.0");
  });

  it("should sort history by date ascending for chart", () => {
    const history = [
      { value: "100.00", recordedAt: new Date("2025-01-01") },
      { value: "50.00", recordedAt: new Date("2024-01-01") },
      { value: "75.00", recordedAt: new Date("2024-06-01") },
    ];

    const sorted = [...history].sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime());
    expect(parseFloat(sorted[0].value)).toBe(50);
    expect(parseFloat(sorted[1].value)).toBe(75);
    expect(parseFloat(sorted[2].value)).toBe(100);
  });
});

// ---- eBay Lookup Tests ----

describe("eBay Lookup — result processing", () => {
  const mockItems = [
    { price: 45.0 },
    { price: 52.5 },
    { price: 38.0 },
    { price: 60.0 },
    { price: 50.0 },
  ];

  it("should calculate average price correctly", () => {
    const prices = mockItems.map((i) => i.price);
    const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
    expect(avg).toBe(49.1);
  });

  it("should find min and max prices", () => {
    const prices = mockItems.map((i) => i.price);
    expect(Math.min(...prices)).toBe(38.0);
    expect(Math.max(...prices)).toBe(60.0);
  });

  it("should handle empty results gracefully", () => {
    const prices: number[] = [];
    const avg = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
    const min = prices.length > 0 ? Math.min(...prices) : 0;
    const max = prices.length > 0 ? Math.max(...prices) : 0;
    expect(avg).toBe(0);
    expect(min).toBe(0);
    expect(max).toBe(0);
  });

  it("should filter out zero prices", () => {
    const items = [{ price: 0 }, { price: 45.0 }, { price: 0 }, { price: 52.0 }];
    const validPrices = items.map((i) => i.price).filter((p) => p > 0);
    expect(validPrices).toHaveLength(2);
    expect(validPrices).toEqual([45.0, 52.0]);
  });

  it("should build a sensible eBay search query from card fields", () => {
    const card = {
      player: "Lionel Messi",
      year: "2021",
      setName: "Topps Chrome",
      name: "Messi Gold Refractor",
    };
    const query = [card.player, card.year, card.setName, card.name]
      .filter(Boolean)
      .join(" ")
      .trim();
    expect(query).toBe("Lionel Messi 2021 Topps Chrome Messi Gold Refractor");
  });
});
