import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { cardRouter } from "./cardRouter";
import { sealedRouter } from "./sealedRouter";
import { z } from "zod";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  user: router({
    // Get the current user's preferences (currency)
    preferences: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");
      const row = await db
        .select({ currency: users.currency })
        .from(users)
        .where(eq(users.id, ctx.user.id))
        .limit(1);
      return { currency: row[0]?.currency ?? "USD" };
    }),
    // Update the current user's currency preference
    setCurrency: protectedProcedure
      .input(z.object({ currency: z.enum(["USD", "EUR", "GBP", "DKK"]) }))
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");
        await db
          .update(users)
          .set({ currency: input.currency })
          .where(eq(users.id, ctx.user.id));
        return { success: true, currency: input.currency };
      }),
  }),

  cards: cardRouter,
  sealed: sealedRouter,
});

export type AppRouter = typeof appRouter;
