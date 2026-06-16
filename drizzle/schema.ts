import {
  boolean,
  decimal,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
  currency: mysqlEnum("currency", ["USD", "EUR", "GBP", "DKK"]).default("USD").notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Cards table — the main inventory of the collection.
 */
export const cards = mysqlTable("cards", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),

  // Identity
  name: varchar("name", { length: 255 }).notNull(),
  category: mysqlEnum("category", ["pokemon", "soccer", "basketball", "football", "other"]).notNull(),
  sport: varchar("sport", { length: 64 }),
  player: varchar("player", { length: 255 }),
  team: varchar("team", { length: 255 }),
  year: varchar("year", { length: 10 }),
  setName: varchar("setName", { length: 255 }),
  cardNumber: varchar("cardNumber", { length: 64 }),
  parallel: varchar("parallel", { length: 128 }),
  serialNumber: varchar("serialNumber", { length: 64 }),
  isRookie: boolean("isRookie").default(false),
  isAutograph: boolean("isAutograph").default(false),
  isPatch: boolean("isPatch").default(false),
  isGraded: boolean("isGraded").default(false),
  gradeCompany: varchar("gradeCompany", { length: 64 }),
  gradeValue: varchar("gradeValue", { length: 16 }),
  certNumber: varchar("certNumber", { length: 64 }),
  condition: mysqlEnum("condition", ["raw", "poor", "fair", "good", "very_good", "excellent", "near_mint", "mint", "gem_mint"]).default("near_mint"),

  // Value tracking
  purchasePrice: decimal("purchasePrice", { precision: 10, scale: 2 }),
  currentValue: decimal("currentValue", { precision: 10, scale: 2 }),
  purchaseDate: timestamp("purchaseDate"),

  // Photo
  imageUrl: text("imageUrl"),
  imageKey: varchar("imageKey", { length: 512 }),
  imageBackUrl: text("imageBackUrl"),
  imageBackKey: varchar("imageBackKey", { length: 512 }),

  // Notes
  notes: text("notes"),

  // Status
  status: mysqlEnum("status", ["collection", "wishlist", "for_sale", "sold", "traded", "draft"]).default("collection").notNull(),

  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Card = typeof cards.$inferSelect;
export type InsertCard = typeof cards.$inferInsert;

/**
 * Transactions table — tracks buy/sell/trade history.
 */
export const transactions = mysqlTable("transactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  cardId: int("cardId")
    .references(() => cards.id, { onDelete: "set null" }),

  type: mysqlEnum("type", ["buy", "sell", "trade"]).notNull(),
  price: decimal("price", { precision: 10, scale: 2 }),
  counterparty: varchar("counterparty", { length: 255 }),
  platform: varchar("platform", { length: 128 }),
  notes: text("notes"),
  transactionDate: timestamp("transactionDate").defaultNow().notNull(),

  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = typeof transactions.$inferInsert;

/**
 * Price history table — logs value snapshots for each card over time.
 */
export const priceHistory = mysqlTable("price_history", {
  id: int("id").autoincrement().primaryKey(),
  cardId: int("cardId")
    .notNull()
    .references(() => cards.id, { onDelete: "cascade" }),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),

  value: decimal("value", { precision: 10, scale: 2 }).notNull(),
  source: mysqlEnum("source", ["manual", "ebay_lookup", "import"]).default("manual").notNull(),
  notes: text("notes"),

  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
});

export type PriceHistory = typeof priceHistory.$inferSelect;
export type InsertPriceHistory = typeof priceHistory.$inferInsert;

/**
 * PSA cert cache — stores results from PSA API to avoid re-fetching.
 */
export const psaCertCache = mysqlTable("psa_cert_cache", {
  id: int("id").autoincrement().primaryKey(),
  certNumber: varchar("certNumber", { length: 32 }).notNull().unique(),
  resultJson: text("resultJson").notNull(),
  fetchedAt: timestamp("fetchedAt").defaultNow().notNull(),
});

export type PsaCertCache = typeof psaCertCache.$inferSelect;
export type InsertPsaCertCache = typeof psaCertCache.$inferInsert;

/**
 * Sealed Products table — booster boxes, ETBs, blisters, etc.
 */
export const sealedProducts = mysqlTable("sealed_products", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),

  // Identity
  name: varchar("name", { length: 255 }).notNull(),
  category: mysqlEnum("category", ["pokemon", "soccer", "basketball", "football", "other"]).notNull(),
  setName: varchar("setName", { length: 255 }),
  year: varchar("year", { length: 10 }),
  productType: varchar("productType", { length: 128 }), // e.g. "Booster Box", "ETB", "Blister"
  language: varchar("language", { length: 64 }),
  quantity: int("quantity").default(1).notNull(),

  // Value tracking
  purchasePrice: decimal("purchasePrice", { precision: 10, scale: 2 }),
  currentValue: decimal("currentValue", { precision: 10, scale: 2 }),
  purchaseDate: timestamp("purchaseDate"),

  // Photo
  imageUrl: text("imageUrl"),
  imageKey: varchar("imageKey", { length: 512 }),

  // Notes
  notes: text("notes"),

  // Status
  status: mysqlEnum("status", ["collection", "for_sale", "sold"]).default("collection").notNull(),

  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SealedProduct = typeof sealedProducts.$inferSelect;
export type InsertSealedProduct = typeof sealedProducts.$inferInsert;

/**
 * Sealed product price history — logs value snapshots for sealed products.
 */
export const sealedPriceHistory = mysqlTable("sealed_price_history", {
  id: int("id").autoincrement().primaryKey(),
  sealedProductId: int("sealedProductId")
    .notNull()
    .references(() => sealedProducts.id, { onDelete: "cascade" }),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),

  value: decimal("value", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),

  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
});

export type SealedPriceHistory = typeof sealedPriceHistory.$inferSelect;
export type InsertSealedPriceHistory = typeof sealedPriceHistory.$inferInsert;
