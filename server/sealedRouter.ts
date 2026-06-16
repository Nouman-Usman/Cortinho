import { z } from "zod";
import { protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { sealedProducts, sealedPriceHistory } from "../drizzle/schema";
import { and, eq, desc, like, sql } from "drizzle-orm";
import { storagePut } from "./storage";

const CATEGORY_VALUES = ["pokemon", "soccer", "basketball", "football", "other"] as const;

const upsertSealedSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1),
  category: z.enum(CATEGORY_VALUES),
  setName: z.string().optional(),
  year: z.string().optional(),
  productType: z.string().optional(),
  language: z.string().optional(),
  quantity: z.number().int().min(1).default(1),
  purchasePrice: z.number().optional(),
  currentValue: z.number().optional(),
  purchaseDate: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["collection", "for_sale", "sold"]).default("collection"),
  imageBase64: z.string().optional(), // new upload
  imageUrl: z.string().optional(),    // keep existing
  imageKey: z.string().optional(),
});

export const sealedRouter = router({
  /** Create or update a sealed product */
  upsert: protectedProcedure
    .input(upsertSealedSchema)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      let imageUrl = input.imageUrl ?? null;
      let imageKey = input.imageKey ?? null;

      // Upload new image if provided (base64 data URL)
      if (input.imageBase64) {
        // Strip data URL prefix if present
        const base64Data = input.imageBase64.replace(/^data:[^;]+;base64,/, "");
        const buffer = Buffer.from(base64Data, "base64");
        const ext = input.imageBase64.startsWith("data:image/png") ? "png" : "jpg";
        const key = `sealed/${ctx.user.id}/${Date.now()}.${ext}`;
        const uploaded = await storagePut(key, buffer, ext === "png" ? "image/png" : "image/jpeg");
        imageUrl = uploaded.url;
        imageKey = uploaded.key;
      }

      const payload = {
        userId: ctx.user.id,
        name: input.name,
        category: input.category,
        setName: input.setName ?? null,
        year: input.year ?? null,
        productType: input.productType ?? null,
        language: input.language ?? null,
        quantity: input.quantity,
        purchasePrice: input.purchasePrice != null ? String(input.purchasePrice) : null,
        currentValue: input.currentValue != null ? String(input.currentValue) : null,
        purchaseDate: input.purchaseDate ? new Date(input.purchaseDate) : null,
        notes: input.notes ?? null,
        status: input.status,
        imageUrl,
        imageKey,
      };

      if (input.id) {
        // Update
        const existing = await db
          .select({ id: sealedProducts.id, userId: sealedProducts.userId })
          .from(sealedProducts)
          .where(and(eq(sealedProducts.id, input.id), eq(sealedProducts.userId, ctx.user.id)))
          .limit(1);
        if (!existing.length) throw new Error("Not found");
        await db.update(sealedProducts).set(payload).where(eq(sealedProducts.id, input.id));
        return { id: input.id };
      } else {
        const [result] = await db.insert(sealedProducts).values(payload);
        return { id: (result as any).insertId as number };
      }
    }),

  /** List sealed products for the current user */
  list: protectedProcedure
    .input(z.object({
      search: z.string().optional(),
      category: z.enum(CATEGORY_VALUES).optional(),
      status: z.enum(["collection", "for_sale", "sold"]).optional(),
      page: z.number().int().min(1).default(1),
      limit: z.number().int().min(1).max(10000).default(20),
    }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const conditions = [eq(sealedProducts.userId, ctx.user.id)];
      if (input.search) conditions.push(like(sealedProducts.name, `%${input.search}%`));
      if (input.category) conditions.push(eq(sealedProducts.category, input.category));
      if (input.status) conditions.push(eq(sealedProducts.status, input.status));

      const offset = (input.page - 1) * input.limit;
      const [items, countRows] = await Promise.all([
        db.select().from(sealedProducts)
          .where(and(...conditions))
          .orderBy(desc(sealedProducts.createdAt))
          .limit(input.limit)
          .offset(offset),
        db.select({ count: sql<number>`count(*)` }).from(sealedProducts).where(and(...conditions)),
      ]);

      return { items, total: Number(countRows[0]?.count ?? 0) };
    }),

  /** Get a single sealed product */
  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      const rows = await db.select().from(sealedProducts)
        .where(and(eq(sealedProducts.id, input.id), eq(sealedProducts.userId, ctx.user.id)))
        .limit(1);
      if (!rows.length) throw new Error("Not found");
      return rows[0];
    }),

  /** Delete a sealed product */
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      const rows = await db.select({ imageKey: sealedProducts.imageKey })
        .from(sealedProducts)
        .where(and(eq(sealedProducts.id, input.id), eq(sealedProducts.userId, ctx.user.id)))
        .limit(1);
      if (!rows.length) throw new Error("Not found");
      // Note: S3 key deletion is handled by the storage layer on next upload
      await db.delete(sealedProducts).where(eq(sealedProducts.id, input.id));
      return { success: true };
    }),

  /** Price history sub-router */
  priceHistory: router({
    list: protectedProcedure
      .input(z.object({ sealedProductId: z.number() }))
      .query(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        return db.select().from(sealedPriceHistory)
          .where(and(
            eq(sealedPriceHistory.sealedProductId, input.sealedProductId),
            eq(sealedPriceHistory.userId, ctx.user.id),
          ))
          .orderBy(desc(sealedPriceHistory.recordedAt));
      }),

    add: protectedProcedure
      .input(z.object({
        sealedProductId: z.number(),
        value: z.number(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        // Verify ownership
        const rows = await db.select({ id: sealedProducts.id })
          .from(sealedProducts)
          .where(and(eq(sealedProducts.id, input.sealedProductId), eq(sealedProducts.userId, ctx.user.id)))
          .limit(1);
        if (!rows.length) throw new Error("Not found");

        await db.insert(sealedPriceHistory).values({
          sealedProductId: input.sealedProductId,
          userId: ctx.user.id,
          value: String(input.value),
          notes: input.notes ?? null,
        });
        // Update currentValue
        await db.update(sealedProducts)
          .set({ currentValue: String(input.value) })
          .where(eq(sealedProducts.id, input.sealedProductId));
        return { success: true };
      }),
  }),

  /** Aggregate stats for sealed products (for Collection page) */
  stats: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");
    const rows = await db
      .select({
        category: sealedProducts.category,
        currentValue: sealedProducts.currentValue,
        purchasePrice: sealedProducts.purchasePrice,
        quantity: sealedProducts.quantity,
        status: sealedProducts.status,
      })
      .from(sealedProducts)
      .where(eq(sealedProducts.userId, ctx.user.id));

    const collectionRows = rows.filter((r) => r.status === "collection");
    const totalValue = collectionRows.reduce((s, r) => s + Number(r.currentValue ?? 0), 0);
    const totalCost = collectionRows.reduce((s, r) => s + Number(r.purchasePrice ?? 0), 0);
    const count = collectionRows.length;

    const byCat: Record<string, { count: number; value: number }> = {};
    for (const r of collectionRows) {
      const cat = r.category ?? "other";
      if (!byCat[cat]) byCat[cat] = { count: 0, value: 0 };
      byCat[cat].count += 1;
      byCat[cat].value += Number(r.currentValue ?? 0);
    }

    return { count, totalValue, totalCost, byCat };
  }),
});
