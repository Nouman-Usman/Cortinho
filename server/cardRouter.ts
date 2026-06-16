import { and, asc, desc, eq, like, or, sql } from "drizzle-orm";
import { z } from "zod";
import { cards, transactions, priceHistory, psaCertCache } from "../drizzle/schema";
import { getDb } from "./db";
import { storagePut } from "./storage";
import { protectedProcedure, router } from "./_core/trpc";
import { lookupPokemonCard, searchPokemonCards, getSetCards, getAllSets, getSetById } from "./pokemonDb";

// ---- Zod schemas ----

const cardUpsertSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1),
  category: z.enum(["pokemon", "soccer", "basketball", "football", "other"]),
  sport: z.string().optional().nullable(),
  player: z.string().optional().nullable(),
  team: z.string().optional().nullable(),
  year: z.string().optional().nullable(),
  setName: z.string().optional().nullable(),
  cardNumber: z.string().optional().nullable(),
  parallel: z.string().optional().nullable(),
  serialNumber: z.string().optional().nullable(),
  isRookie: z.boolean().optional(),
  isAutograph: z.boolean().optional(),
  isPatch: z.boolean().optional(),
  isGraded: z.boolean().optional(),
  gradeCompany: z.string().optional().nullable(),
  gradeValue: z.string().optional().nullable(),
  certNumber: z.string().optional().nullable(),
  condition: z
    .enum(["raw", "poor", "fair", "good", "very_good", "excellent", "near_mint", "mint", "gem_mint"])
    .optional()
    .nullable(),
  purchasePrice: z.string().optional().nullable(),
  currentValue: z.string().optional().nullable(),
  purchaseDate: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  imageKey: z.string().optional().nullable(),
  imageBackUrl: z.string().optional().nullable(),
  imageBackKey: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  status: z.enum(["collection", "wishlist", "for_sale", "sold", "traded", "draft"]).optional(),
});

const transactionUpsertSchema = z.object({
  id: z.number().optional(),
  cardId: z.number().optional().nullable(),
  type: z.enum(["buy", "sell", "trade"]),
  price: z.string().optional().nullable(),
  counterparty: z.string().optional().nullable(),
  platform: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  transactionDate: z.string().optional().nullable(),
});

const listCardsSchema = z.object({
  search: z.string().optional(),
  category: z.enum(["pokemon", "soccer", "basketball", "football", "other", "all"]).optional(),
  status: z.enum(["collection", "wishlist", "for_sale", "sold", "traded", "draft", "all"]).optional(),
  sortBy: z.enum(["createdAt", "name", "currentValue", "purchasePrice", "year"]).optional(),
  sortDir: z.enum(["asc", "desc"]).optional(),
  page: z.number().min(1).optional(),
  limit: z.number().min(1).max(10000).optional(),
  isRookie: z.boolean().optional(),
  isAutograph: z.boolean().optional(),
  isGraded: z.boolean().optional(),
});

// CSV import row schema — all fields optional except name and category
const csvImportRowSchema = z.object({
  name: z.string().min(1),
  category: z.enum(["pokemon", "soccer", "basketball", "football", "other"]).default("other"),
  player: z.string().optional().nullable(),
  team: z.string().optional().nullable(),
  year: z.string().optional().nullable(),
  setName: z.string().optional().nullable(),
  cardNumber: z.string().optional().nullable(),
  parallel: z.string().optional().nullable(),
  serialNumber: z.string().optional().nullable(),
  condition: z.enum(["raw", "poor", "fair", "good", "very_good", "excellent", "near_mint", "mint", "gem_mint"]).optional().nullable(),
  purchasePrice: z.string().optional().nullable(),
  currentValue: z.string().optional().nullable(),
  purchaseDate: z.string().optional().nullable(),
  status: z.enum(["collection", "wishlist", "for_sale", "sold", "traded"]).optional().nullable(),
  isRookie: z.union([z.boolean(), z.string()]).optional().nullable(),
  isAutograph: z.union([z.boolean(), z.string()]).optional().nullable(),
  isPatch: z.union([z.boolean(), z.string()]).optional().nullable(),
  isGraded: z.union([z.boolean(), z.string()]).optional().nullable(),
  gradeCompany: z.string().optional().nullable(),
  gradeValue: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

function parseBool(val: any): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") return ["true", "yes", "1", "y"].includes(val.toLowerCase());
  return false;
}

// ---- Router ----

export const cardRouter = router({
  // Upload image and return URL
  uploadImage: protectedProcedure
    .input(
      z.object({
        filename: z.string(),
        contentType: z.string(),
        dataBase64: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const buffer = Buffer.from(input.dataBase64, "base64");
      const key = `cards/${ctx.user.id}/${Date.now()}-${input.filename}`;
      const result = await storagePut(key, buffer, input.contentType);
      return result;
    }),

  // List cards with filtering/search/pagination
  list: protectedProcedure.input(listCardsSchema).query(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const page = input.page ?? 1;
    const limit = input.limit ?? 20;
    const offset = (page - 1) * limit;

    const conditions = [eq(cards.userId, ctx.user.id)];

    if (input.category && input.category !== "all") {
      conditions.push(eq(cards.category, input.category));
    }

    if (input.status && input.status !== "all") {
      conditions.push(eq(cards.status, input.status));
    }

    if (input.search) {
      const term = `%${input.search}%`;
      conditions.push(
        or(
          like(cards.name, term),
          like(cards.player, term),
          like(cards.team, term),
          like(cards.setName, term),
          like(cards.cardNumber, term)
        )!
      );
    }

    if (input.isRookie === true) {
      conditions.push(eq(cards.isRookie, true));
    }

     if (input.isAutograph === true) {
      conditions.push(eq(cards.isAutograph, true));
    }
    if (input.isGraded === true) {
      conditions.push(eq(cards.isGraded, true));
    }
    const where = and(...conditions);

    const sortCol = input.sortBy ?? "createdAt";
    const sortDir = input.sortDir ?? "desc";

    const colMap: Record<string, any> = {
      createdAt: cards.createdAt,
      name: cards.name,
      currentValue: cards.currentValue,
      purchasePrice: cards.purchasePrice,
      year: cards.year,
    };

    const orderBy = sortDir === "asc" ? asc(colMap[sortCol]) : desc(colMap[sortCol]);

    const [rows, countResult] = await Promise.all([
      db.select().from(cards).where(where).orderBy(orderBy).limit(limit).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(cards).where(where),
    ]);

    const total = Number(countResult[0]?.count ?? 0);

    // Fetch last 2 price history entries per card to compute trend
    let trendMap: Record<number, number | null> = {};
    if (rows.length > 0) {
      const cardIds = rows.map((r) => r.id);
      // Get the 2 most recent price history entries for each card
      const recentPrices = await db
        .select()
        .from(priceHistory)
        .where(
          and(
            eq(priceHistory.userId, ctx.user.id),
            sql`${priceHistory.cardId} IN (${sql.raw(cardIds.join(","))})`
          )
        )
        .orderBy(desc(priceHistory.recordedAt));
      // Group by cardId and take last 2
      const grouped: Record<number, number[]> = {};
      for (const row of recentPrices) {
        if (!grouped[row.cardId]) grouped[row.cardId] = [];
        if (grouped[row.cardId].length < 2) {
          grouped[row.cardId].push(parseFloat(String(row.value)));
        }
      }
      for (const [cardId, vals] of Object.entries(grouped)) {
        if (vals.length >= 2) {
          // vals[0] = most recent, vals[1] = previous
          trendMap[Number(cardId)] = vals[0] - vals[1];
        } else {
          trendMap[Number(cardId)] = null;
        }
      }
    }

    return {
      cards: rows.map((r) => ({
        ...r,
        priceTrend: trendMap[r.id] ?? null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }),

  // Get a single card
  get: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const result = await db
      .select()
      .from(cards)
      .where(and(eq(cards.id, input.id), eq(cards.userId, ctx.user.id)))
      .limit(1);

    if (!result.length) throw new Error("Card not found");
    return result[0];
  }),

  // Create or update a card
  upsert: protectedProcedure.input(cardUpsertSchema).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const { id, purchaseDate, currentValue, ...rest } = input;

    const values = {
      ...rest,
      currentValue: currentValue ?? null,
      userId: ctx.user.id,
      purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
    };

    if (id) {
      // Update — also log price history if currentValue changed
      const existing = await db
        .select({ currentValue: cards.currentValue })
        .from(cards)
        .where(and(eq(cards.id, id), eq(cards.userId, ctx.user.id)))
        .limit(1);

      await db
        .update(cards)
        .set(values)
        .where(and(eq(cards.id, id), eq(cards.userId, ctx.user.id)));

      // Log price history if value changed
      const newValue = parseFloat(currentValue ?? "0") || 0;
      const oldValue = parseFloat(String(existing[0]?.currentValue ?? "0")) || 0;
      if (newValue > 0 && newValue !== oldValue) {
        await db.insert(priceHistory).values({
          cardId: id,
          userId: ctx.user.id,
          value: String(newValue),
          source: "manual",
        } as any);
      }

      const updated = await db
        .select()
        .from(cards)
        .where(and(eq(cards.id, id), eq(cards.userId, ctx.user.id)))
        .limit(1);
      return updated[0];
    } else {
      // Insert
      const result = await db.insert(cards).values(values as any);
      const insertId = (result as any)[0]?.insertId ?? (result as any).insertId;

      // Log initial price history if value provided
      const newValue = parseFloat(currentValue ?? "0") || 0;
      if (newValue > 0) {
        await db.insert(priceHistory).values({
          cardId: insertId,
          userId: ctx.user.id,
          value: String(newValue),
          source: "manual",
        } as any);
      }

      const inserted = await db.select().from(cards).where(eq(cards.id, insertId)).limit(1);
      return inserted[0];
    }
  }),

  // Delete a card
  delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    await db.delete(cards).where(and(eq(cards.id, input.id), eq(cards.userId, ctx.user.id)));
    return { success: true };
  }),

  // Stats for dashboard
  stats: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const allCards = await db
      .select({
        category: cards.category,
        status: cards.status,
        currentValue: cards.currentValue,
        purchasePrice: cards.purchasePrice,
      })
      .from(cards)
      .where(eq(cards.userId, ctx.user.id));

    const totalCards = allCards.length;
    const collectionCards = allCards.filter((c) => c.status === "collection");
    const wishlistCards = allCards.filter((c) => c.status === "wishlist");
    const forSaleCards = allCards.filter((c) => c.status === "for_sale");
    const soldCards = allCards.filter((c) => c.status === "sold");

    const totalValue = collectionCards.reduce((sum, c) => sum + Number(c.currentValue ?? 0), 0);
    const totalCost = collectionCards.reduce((sum, c) => sum + Number(c.purchasePrice ?? 0), 0);

    const byCategory: Record<string, number> = {};
    for (const c of collectionCards) {
      byCategory[c.category] = (byCategory[c.category] ?? 0) + 1;
    }

    return {
      totalCards,
      collectionCount: collectionCards.length,
      wishlistCount: wishlistCards.length,
      forSaleCount: forSaleCards.length,
      soldCount: soldCards.length,
      totalValue,
      totalCost,
      profitLoss: totalValue - totalCost,
      byCategory,
    };
  }),

  // ---- Duplicate Detection ----
  checkDuplicate: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        setName: z.string().optional().nullable(),
        cardNumber: z.string().optional().nullable(),
        excludeId: z.number().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const conditions = [
        eq(cards.userId, ctx.user.id),
        eq(cards.name, input.name),
        eq(cards.status, "collection"),
      ];

      if (input.setName) conditions.push(eq(cards.setName, input.setName) as any);
      if (input.cardNumber) conditions.push(eq(cards.cardNumber, input.cardNumber) as any);
      if (input.excludeId) {
        const { ne } = await import("drizzle-orm");
        conditions.push(ne(cards.id, input.excludeId) as any);
      }

      const matches = await db
        .select({ id: cards.id, name: cards.name, setName: cards.setName, cardNumber: cards.cardNumber, imageUrl: cards.imageUrl })
        .from(cards)
        .where(and(...conditions))
        .limit(3);

      return matches;
    }),

  // ---- Portfolio Value History (for Dashboard chart) ----
  portfolioValueHistory: protectedProcedure
    .input(z.object({ days: z.number().optional() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const daysBack = input.days ?? 90;
      const since = new Date();
      since.setDate(since.getDate() - daysBack);

      // Get all price history entries for this user within the window
      const rows = await db
        .select({
          cardId: priceHistory.cardId,
          value: priceHistory.value,
          recordedAt: priceHistory.recordedAt,
        })
        .from(priceHistory)
        .where(
          and(
            eq(priceHistory.userId, ctx.user.id),
            sql`${priceHistory.recordedAt} >= ${since.toISOString().slice(0, 19).replace("T", " ")}`
          )
        )
        .orderBy(asc(priceHistory.recordedAt));

      // Group by date (YYYY-MM-DD) and sum values per day
      // For each day, we want the total portfolio value = sum of latest price per card
      // Simplified: aggregate all logged prices per day as a running total indicator
      const byDate: Record<string, number> = {};
      for (const row of rows) {
        const dateKey = new Date(row.recordedAt).toISOString().slice(0, 10);
        byDate[dateKey] = (byDate[dateKey] ?? 0) + Number(row.value);
      }

      return Object.entries(byDate)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, value]) => ({ date, value }));
    }),

  // ---- Price History ----
  priceHistory: router({
    list: protectedProcedure
      .input(z.object({ cardId: z.number() }))
      .query(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const rows = await db
          .select()
          .from(priceHistory)
          .where(
            and(
              eq(priceHistory.cardId, input.cardId),
              eq(priceHistory.userId, ctx.user.id)
            )
          )
          .orderBy(asc(priceHistory.recordedAt));

        return rows;
      }),

    add: protectedProcedure
      .input(
        z.object({
          cardId: z.number(),
          value: z.string(),
          source: z.enum(["manual", "ebay_lookup", "import"]).optional(),
          notes: z.string().optional().nullable(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        // Verify card belongs to user
        const card = await db
          .select({ id: cards.id })
          .from(cards)
          .where(and(eq(cards.id, input.cardId), eq(cards.userId, ctx.user.id)))
          .limit(1);
        if (!card.length) throw new Error("Card not found");

        await db.insert(priceHistory).values({
          cardId: input.cardId,
          userId: ctx.user.id,
          value: input.value,
          source: input.source ?? "manual",
          notes: input.notes ?? null,
        } as any);

        // Also update the card's currentValue
        await db
          .update(cards)
          .set({ currentValue: input.value })
          .where(and(eq(cards.id, input.cardId), eq(cards.userId, ctx.user.id)));

        return { success: true };
      }),
  }),

  // ---- PriceCharting Price Lookup ----
  priceLookup: protectedProcedure
    .input(
      z.object({
        query: z.string().min(1),
      })
    )
    .query(async ({ input }) => {
      // Use PriceCharting public products search — returns up to 20 matches with prices
      const token = process.env.PRICECHARTING_TOKEN ?? "c0b53bce27c1bdab90b1605249e600dc43dfd1d5";
      const url = `https://www.pricecharting.com/api/products?t=${token}&q=${encodeURIComponent(input.query)}`;

      try {
        const resp = await fetch(url, {
          headers: {
            "User-Agent": "TCGVault/1.0",
            "Accept": "application/json",
          },
        });

        if (!resp.ok) {
          throw new Error(`PriceCharting API error: ${resp.status}`);
        }

        const data = await resp.json();

        if (data.status !== "success") {
          throw new Error(data["error-message"] ?? "PriceCharting search failed");
        }

        const products = (data.products ?? []).slice(0, 10);

        // For each product, fetch detailed prices
        const detailedResults = await Promise.all(
          products.map(async (p: any) => {
            try {
              const detailUrl = `https://www.pricecharting.com/api/product?t=${token}&id=${p.id}`;
              const detailResp = await fetch(detailUrl, {
                headers: { "User-Agent": "TCGVault/1.0", "Accept": "application/json" },
              });
              if (!detailResp.ok) return null;
              const detail = await detailResp.json();
              if (detail.status !== "success") return null;
              return {
                id: detail.id,
                name: detail["product-name"] ?? p["product-name"] ?? "",
                consoleName: detail["console-name"] ?? p["console-name"] ?? "",
                url: `https://www.pricecharting.com/game/${encodeURIComponent(detail["console-name"] ?? "")}/${encodeURIComponent(detail["product-name"] ?? "")}`,
                prices: {
                  ungraded: detail["loose-price"] != null ? detail["loose-price"] / 100 : null,
                  psa9: detail["manual-only-price"] != null ? detail["manual-only-price"] / 100 : null,
                  psa10: detail["graded-price"] != null ? detail["graded-price"] / 100 : null,
                  bgs10: detail["bgs-10-price"] != null ? detail["bgs-10-price"] / 100 : null,
                  cgc10: detail["condition-17-price"] != null ? detail["condition-17-price"] / 100 : null,
                  sgc10: detail["condition-18-price"] != null ? detail["condition-18-price"] / 100 : null,
                },
              };
            } catch {
              return null;
            }
          })
        );

        const results = detailedResults.filter(Boolean);

        return { results };
      } catch (err: any) {
        throw new Error(err?.message ?? "Failed to fetch PriceCharting data");
      }
    }),

  // ---- CSV Bulk Import ----
  importCsv: protectedProcedure
    .input(
      z.object({
        rows: z.array(csvImportRowSchema),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const results = { imported: 0, skipped: 0, errors: [] as string[] };

      for (const row of input.rows) {
        try {
          const values = {
            userId: ctx.user.id,
            name: row.name,
            category: row.category,
            player: row.player ?? null,
            team: row.team ?? null,
            year: row.year ?? null,
            setName: row.setName ?? null,
            cardNumber: row.cardNumber ?? null,
            parallel: row.parallel ?? null,
            serialNumber: row.serialNumber ?? null,
            condition: (row.condition as any) ?? "near_mint",
            purchasePrice: row.purchasePrice ?? null,
            currentValue: row.currentValue ?? null,
            purchaseDate: row.purchaseDate ? new Date(row.purchaseDate) : null,
            status: (row.status as any) ?? "collection",
            isRookie: parseBool(row.isRookie),
            isAutograph: parseBool(row.isAutograph),
            isPatch: parseBool(row.isPatch),
            isGraded: parseBool(row.isGraded),
            gradeCompany: row.gradeCompany ?? null,
            gradeValue: row.gradeValue ?? null,
            notes: row.notes ?? null,
          };

          const result = await db.insert(cards).values(values as any);
          const insertId = (result as any)[0]?.insertId ?? (result as any).insertId;

          // Log initial price history if value provided
          const val = parseFloat(row.currentValue ?? "0") || 0;
          if (val > 0 && insertId) {
            await db.insert(priceHistory).values({
              cardId: insertId,
              userId: ctx.user.id,
              value: String(val),
              source: "import",
            } as any);
          }

          results.imported++;
        } catch (err: any) {
          results.skipped++;
          results.errors.push(`Row "${row.name}": ${err?.message ?? "Unknown error"}`);
        }
      }

      return results;
    }),

  // Transactions
  transactions: router({
    list: protectedProcedure
      .input(z.object({ page: z.number().min(1).optional(), limit: z.number().min(1).max(100).optional() }))
      .query(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const page = input.page ?? 1;
        const limit = input.limit ?? 20;
        const offset = (page - 1) * limit;

        const [rows, countResult] = await Promise.all([
          db
            .select()
            .from(transactions)
            .where(eq(transactions.userId, ctx.user.id))
            .orderBy(desc(transactions.transactionDate))
            .limit(limit)
            .offset(offset),
          db
            .select({ count: sql<number>`count(*)` })
            .from(transactions)
            .where(eq(transactions.userId, ctx.user.id)),
        ]);

        return {
          transactions: rows,
          total: Number(countResult[0]?.count ?? 0),
          page,
          limit,
        };
      }),

    upsert: protectedProcedure.input(transactionUpsertSchema).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const { id, transactionDate, ...rest } = input;

      const values = {
        ...rest,
        userId: ctx.user.id,
        transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
      };

      if (id) {
        await db
          .update(transactions)
          .set(values)
          .where(and(eq(transactions.id, id), eq(transactions.userId, ctx.user.id)));
        const updated = await db
          .select()
          .from(transactions)
          .where(and(eq(transactions.id, id), eq(transactions.userId, ctx.user.id)))
          .limit(1);
        return updated[0];
      } else {
        const result = await db.insert(transactions).values(values as any);
        const insertId = (result as any)[0]?.insertId ?? (result as any).insertId;
        const inserted = await db
          .select()
          .from(transactions)
          .where(eq(transactions.id, insertId))
          .limit(1);
        return inserted[0];
      }
    }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        await db
          .delete(transactions)
          .where(and(eq(transactions.id, input.id), eq(transactions.userId, ctx.user.id)));
        return { success: true };
      }),
  }),

  // ---- PSA Certificate Lookup ----
  psaCertLookup: protectedProcedure
    .input(z.object({ certNumber: z.string().min(1), forceRefresh: z.boolean().optional() }))
    .query(async ({ input }) => {
      const certNum = input.certNumber.trim().replace(/[^0-9]/g, "");
      if (!certNum) throw new Error("Invalid cert number");

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // ---- Check cache first ----
      if (!input.forceRefresh) {
        const cached = await db
          .select()
          .from(psaCertCache)
          .where(eq(psaCertCache.certNumber, certNum))
          .limit(1);

        if (cached.length > 0) {
          try {
            const parsed = JSON.parse(cached[0].resultJson);
            return { ...parsed, fromCache: true, cachedAt: cached[0].fetchedAt };
          } catch {
            // Cache corrupt — fall through to live fetch
          }
        }
      }

      // ---- Live PSA API call ----
      try {
        const url = `https://api.psacard.com/publicapi/cert/GetByCertNumber/${certNum}`;
        const resp = await fetch(url, {
          headers: {
            "User-Agent": "TCGVault/1.0",
            "Accept": "application/json",
          },
        });

        if (!resp.ok) {
          if (resp.status === 404) throw new Error("Certificate not found. Please check the number and try again.");
          throw new Error(`PSA API error: ${resp.status}`);
        }

        const text = await resp.text();

        // PSA returns quota error as a plain string
        if (text.includes("quota exceeded")) {
          throw new Error("PSA daily limit reached (100/day). Resets at midnight UTC. Try again later.");
        }

        let data: any;
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error("Unexpected response from PSA. Try again.");
        }

        // PSA returns the cert object directly or wrapped in PSACert
        const cert = data?.PSACert ?? data;

        if (!cert || !cert.SpecID) {
          throw new Error("Certificate not found.");
        }

        // Map PSA grade to our grade fields
        const gradeRaw: string = cert.CardGrade ?? "";
        const gradeNum = gradeRaw.replace(/[^0-9.]/g, "");
        const isGraded = gradeNum !== "";

        // Map PSA category to our categories
        const subject: string = (cert.Subject ?? "").toLowerCase();
        let category: string = "other";
        if (subject.includes("pokemon") || subject.includes("pok\u00e9mon")) category = "pokemon";
        else if (subject.includes("soccer") || (subject.includes("football") && subject.includes("soccer"))) category = "soccer";
        else if (subject.includes("basketball")) category = "basketball";
        else if (subject.includes("football")) category = "football";

        const result = {
          certNumber: certNum,
          name: cert.Subject ?? "",
          year: cert.Year ? String(cert.Year) : null,
          setName: cert.Brand ?? cert.Set ?? null,
          cardNumber: cert.CardNumber ?? null,
          player: cert.Subject ?? null,
          gradeCompany: "PSA",
          gradeValue: gradeRaw || null,
          isGraded,
          category,
          specId: cert.SpecID,
          psaUrl: `https://www.psacard.com/cert/${certNum}`,
          labelType: cert.LabelType ?? null,
          reverse: cert.Reverse ?? false,
          fromCache: false,
        };

        // ---- Store in cache ----
        try {
          await db
            .insert(psaCertCache)
            .values({ certNumber: certNum, resultJson: JSON.stringify(result) })
            .onDuplicateKeyUpdate({ set: { resultJson: JSON.stringify(result), fetchedAt: new Date() } });
        } catch {
          // Cache write failure is non-fatal
        }

        return result;
      } catch (err: any) {
        throw new Error(err?.message ?? "Failed to fetch PSA cert data");
      }
    }),

  // ---- AI Card Scan ----
  scanCard: protectedProcedure
    .input(
      z.object({
        imageBase64: z.string().min(1),
        mimeType: z.string().default("image/jpeg"),
        imageBackBase64: z.string().optional().nullable(),
        imageBackMimeType: z.string().optional().nullable(),
      })
    )
    .mutation(async ({ input }) => {
      const { invokeLLM } = await import("./_core/llm.js");
      const dataUrl = `data:${input.mimeType};base64,${input.imageBase64}`;
      const contentParts: any[] = [
        {
          type: "image_url",
          image_url: { url: dataUrl, detail: "high" },
        },
      ];
      if (input.imageBackBase64) {
        const backMime = input.imageBackMimeType ?? "image/jpeg";
        contentParts.push({
          type: "image_url",
          image_url: { url: `data:${backMime};base64,${input.imageBackBase64}`, detail: "high" },
        });
      }
      const imageNote = input.imageBackBase64
        ? "The first image is the FRONT of the card, the second is the BACK. Use both images to extract as many details as possible — the back often contains the cert number for graded slabs."
        : "Analyze this card image and extract as many details as possible.";
      contentParts.push({
        type: "text",
        text: `You are a trading card expert. ${imageNote} Return ONLY a JSON object with these fields (use null for unknown):\n{\n  "name": string,\n  "category": string,\n  "setName": string | null,\n  "cardNumber": string | null,\n  "year": string | null,\n  "player": string | null,\n  "team": string | null,\n  "parallel": string | null,\n  "serialNumber": string | null,\n  "isRookie": boolean,\n  "isAutograph": boolean,\n  "isPatch": boolean,\n  "isGraded": boolean,\n  "gradeCompany": string | null,\n  "gradeValue": string | null,\n  "certNumber": string | null,\n  "condition": string | null\n}\nFor category use one of: pokemon, soccer, basketball, football, other.\nFor condition use one of: mint, near_mint, excellent, good, poor, or null.\nReturn ONLY the JSON, no markdown, no explanation.`,
      });
      const result = await invokeLLM({
        messages: [
          {
            role: "user",
            content: contentParts,
          },
        ],
      });
      const raw = result.choices?.[0]?.message?.content;
      const text = typeof raw === "string" ? raw : JSON.stringify(raw);
      const cleaned = text.replace(/^```[\w]*\n?/m, "").replace(/```$/m, "").trim();
      try {
        return JSON.parse(cleaned) as {
          name?: string;
          category?: string;
          setName?: string | null;
          cardNumber?: string | null;
          year?: string | null;
          player?: string | null;
          team?: string | null;
          parallel?: string | null;
          serialNumber?: string | null;
          isRookie?: boolean;
          isAutograph?: boolean;
          isPatch?: boolean;
          isGraded?: boolean;
          gradeCompany?: string | null;
          gradeValue?: string | null;
          certNumber?: string | null;
          condition?: string | null;
        };
      } catch {
        throw new Error("AI could not parse the card. Please try a clearer photo.");
      }
    }),

  // ---- Pokémon TCG local database endpoints ----

  /** Enrich a scanned Pokémon card with verified data from the local dataset */
  pokemon: {
    lookup: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1),
          number: z.string().optional().nullable(),
          setName: z.string().optional().nullable(),
        })
      )
      .query(async ({ input }) => {
        const result = await lookupPokemonCard(input.name, input.number, input.setName);
        if (!result) return null;
        return {
          confidence: result.confidence,
          card: result.card,
        };
      }),

    search: protectedProcedure
      .input(z.object({ query: z.string().min(1), limit: z.number().optional() }))
      .query(async ({ input }) => {
        return searchPokemonCards(input.query, input.limit ?? 10);
      }),

    setCards: protectedProcedure
      .input(z.object({ setId: z.string() }))
      .query(async ({ input }) => {
        return getSetCards(input.setId);
      }),

    sets: protectedProcedure.query(async () => {
      return getAllSets();
    }),

    setById: protectedProcedure
      .input(z.object({ setId: z.string() }))
      .query(async ({ input }) => {
        return (await getSetById(input.setId)) ?? null;
      }),
  },
});
