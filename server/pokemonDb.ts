/**
 * pokemonDb.ts
 * Loads the bundled Pokémon TCG card index once at startup and exposes
 * fast lookup helpers used by the scan enrichment endpoint.
 *
 * Data source: https://github.com/PokemonTCG/pokemon-tcg-data (MIT-like)
 * Index built at deploy time — covers Base Set through current era (~20 k cards).
 *
 * The JSON files are large (~6 MB) and are NOT tracked in git.
 * In production they are fetched from the CDN URLs below on first use.
 * In development they are read from disk if present (server/data/).
 */

import { existsSync, readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const CDN_INDEX_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663384541342/cxTpBZsYdeAhbRQxS6CuaT/pokemon_index_58014ee0.json";
const CDN_SETS_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663384541342/cxTpBZsYdeAhbRQxS6CuaT/pokemon_sets_209cf344.json";

export interface PokemonCard {
  id: string;
  name: string;
  number: string;
  setId: string;
  setName: string;
  series: string;
  printedTotal: number;
  total: number;
  rarity: string;
  subtypes: string[];
  imageSmall: string;
  imageLarge: string;
}

export interface PokemonSet {
  id: string;
  name: string;
  series: string;
  printedTotal: number;
  total: number;
  releaseDate: string;
  images: { symbol: string; logo: string };
}

let _cards: PokemonCard[] | null = null;
let _sets: PokemonSet[] | null = null;
let _cardsLoading: Promise<PokemonCard[]> | null = null;
let _setsLoading: Promise<PokemonSet[]> | null = null;

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.json() as Promise<T>;
}

async function getCards(): Promise<PokemonCard[]> {
  if (_cards) return _cards;
  if (_cardsLoading) return _cardsLoading;

  _cardsLoading = (async () => {
    const localPath = join(__dirname, "data", "pokemon_index.json");
    if (existsSync(localPath)) {
      const raw = readFileSync(localPath, "utf-8");
      _cards = JSON.parse(raw) as PokemonCard[];
    } else {
      console.log("[pokemonDb] Fetching card index from CDN...");
      _cards = await fetchJson<PokemonCard[]>(CDN_INDEX_URL);
      console.log(`[pokemonDb] Loaded ${_cards.length} cards from CDN`);
    }
    return _cards!;
  })();

  return _cardsLoading;
}

async function getSets(): Promise<PokemonSet[]> {
  if (_sets) return _sets;
  if (_setsLoading) return _setsLoading;

  _setsLoading = (async () => {
    const localPath = join(__dirname, "data", "pokemon_sets.json");
    if (existsSync(localPath)) {
      const raw = readFileSync(localPath, "utf-8");
      _sets = JSON.parse(raw) as PokemonSet[];
    } else {
      console.log("[pokemonDb] Fetching sets from CDN...");
      _sets = await fetchJson<PokemonSet[]>(CDN_SETS_URL);
      console.log(`[pokemonDb] Loaded ${_sets.length} sets from CDN`);
    }
    return _sets!;
  })();

  return _setsLoading;
}

/** Normalise a string for fuzzy matching: lowercase, strip accents, collapse spaces */
function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Strip the "/NNN" suffix from a card number like "4/102" → "4" */
function stripTotal(n: string): string {
  return n.split("/")[0].replace(/^0+/, "") || n;
}

export interface LookupResult {
  card: PokemonCard;
  confidence: "exact" | "high" | "medium";
}

/**
 * Look up a Pokémon card by name + optional number + optional set name.
 * Returns the best match or null if nothing is found.
 */
export async function lookupPokemonCard(
  name: string,
  number?: string | null,
  setName?: string | null
): Promise<LookupResult | null> {
  const cards = await getCards();
  const normName = norm(name);
  const normSet = setName ? norm(setName) : null;
  const normNum = number ? stripTotal(number) : null;

  // 1. Exact: name + number + set all match
  if (normNum && normSet) {
    const exact = cards.find(
      (c) =>
        norm(c.name) === normName &&
        stripTotal(c.number) === normNum &&
        (norm(c.setName) === normSet || norm(c.setId) === normSet)
    );
    if (exact) return { card: exact, confidence: "exact" };
  }

  // 2. High: name + number match (any set)
  if (normNum) {
    const byNameNum = cards.filter(
      (c) => norm(c.name) === normName && stripTotal(c.number) === normNum
    );
    if (byNameNum.length === 1) return { card: byNameNum[0], confidence: "high" };
    // If multiple sets have this card+number, prefer the one whose set name matches
    if (byNameNum.length > 1 && normSet) {
      const setMatch = byNameNum.find(
        (c) => norm(c.setName).includes(normSet) || normSet.includes(norm(c.setName))
      );
      if (setMatch) return { card: setMatch, confidence: "high" };
      return { card: byNameNum[0], confidence: "medium" };
    }
    if (byNameNum.length > 1) return { card: byNameNum[0], confidence: "medium" };
  }

  // 3. Medium: name + set match (no number)
  if (normSet) {
    const byNameSet = cards.filter(
      (c) =>
        norm(c.name) === normName &&
        (norm(c.setName).includes(normSet) || normSet.includes(norm(c.setName)))
    );
    if (byNameSet.length >= 1) return { card: byNameSet[0], confidence: "medium" };
  }

  // 4. Fallback: name only — return most recent (last in array = newest set)
  const byName = cards.filter((c) => norm(c.name) === normName);
  if (byName.length >= 1) return { card: byName[byName.length - 1], confidence: "medium" };

  // 5. Partial name match
  const partial = cards.filter((c) => norm(c.name).startsWith(normName));
  if (partial.length >= 1) return { card: partial[partial.length - 1], confidence: "medium" };

  return null;
}

/**
 * Search cards by name (fuzzy prefix match). Returns up to `limit` results.
 */
export async function searchPokemonCards(
  query: string,
  limit = 10
): Promise<PokemonCard[]> {
  const cards = await getCards();
  const q = norm(query);
  return cards
    .filter((c) => norm(c.name).includes(q))
    .slice(0, limit);
}

/**
 * Get all cards in a set by setId.
 */
export async function getSetCards(setId: string): Promise<PokemonCard[]> {
  const cards = await getCards();
  return cards.filter((c) => c.setId === setId);
}

/**
 * Get all sets.
 */
export async function getAllSets(): Promise<PokemonSet[]> {
  return getSets();
}

/**
 * Get a set by id.
 */
export async function getSetById(setId: string): Promise<PokemonSet | undefined> {
  const sets = await getSets();
  return sets.find((s) => s.id === setId);
}
