/**
 * Unified type exports
 * Import shared types from this single entry point.
 */

export type * from "../drizzle/schema";
export * from "./_core/errors";

// ---- TCG Vault domain types ----

export type CardCategory = "pokemon" | "soccer" | "basketball" | "football" | "other";
export type CardStatus = "collection" | "wishlist" | "for_sale" | "sold" | "traded" | "draft";
export type CardCondition = "raw" | "poor" | "fair" | "good" | "very_good" | "excellent" | "near_mint" | "mint" | "gem_mint";
export type TransactionType = "buy" | "sell" | "trade";

export const CARD_CATEGORIES: { value: CardCategory; label: string; emoji: string }[] = [
  { value: "pokemon", label: "Pokémon", emoji: "👾" },
  { value: "soccer", label: "Soccer", emoji: "⚽" },
  { value: "basketball", label: "Basketball", emoji: "🏀" },
  { value: "football", label: "Football", emoji: "🏈" },
  { value: "other", label: "Other", emoji: "🃏" },
];

export const CARD_CONDITIONS: { value: CardCondition; label: string }[] = [
  { value: "gem_mint", label: "Gem Mint (GM)" },
  { value: "mint", label: "Mint (M)" },
  { value: "near_mint", label: "Near Mint (NM)" },
  { value: "excellent", label: "Excellent (EX)" },
  { value: "very_good", label: "Very Good (VG)" },
  { value: "good", label: "Good (G)" },
  { value: "fair", label: "Fair (F)" },
  { value: "poor", label: "Poor (P)" },
  { value: "raw", label: "Raw (Ungraded)" },
];

export const CARD_STATUSES: { value: CardStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "collection", label: "In Collection" },
  { value: "wishlist", label: "Wishlist" },
  { value: "for_sale", label: "For Sale" },
  { value: "sold", label: "Sold" },
  { value: "traded", label: "Traded" },
];

export const GRADE_COMPANIES = ["PSA", "BGS", "CGC", "SGC", "HGA", "CSG", "Other"];
export const PLATFORMS = ["eBay", "COMC", "Whatnot", "Facebook Marketplace", "Local", "PWCC", "Goldin", "Other"];
