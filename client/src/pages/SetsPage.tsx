/**
 * SetsPage — Set Completion Tracker
 *
 * Shows all Pokémon sets that the user has at least one card from,
 * with a progress bar showing how many cards they have vs. the total in the set.
 * Uses the bundled Pokémon TCG dataset for set metadata.
 */

import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Layers, ChevronRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo } from "react";

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const color =
    pct >= 100 ? "bg-green-600" : pct >= 50 ? "bg-yellow-400" : "bg-blue-400";
  return (
    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function SetsPage() {
  const [search, setSearch] = useState("");

  // Get all the user's collection cards
  const { data: allCardsData, isLoading: cardsLoading } = trpc.cards.list.useQuery({
    status: "collection",
    page: 1,
    limit: 9999,
  });

  // Get all Pokémon sets from the local dataset
  const { data: allSets, isLoading: setsLoading } = trpc.cards.pokemon.sets.useQuery();

  const isLoading = cardsLoading || setsLoading;

  // Build a map of setName → count of user's cards in that set
  const setCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const card of allCardsData?.cards ?? []) {
      if (card.category !== "pokemon") continue;
      const key = (card as any).setName ?? "";
      if (!key) continue;
      map[key] = (map[key] ?? 0) + 1;
    }
    return map;
  }, [allCardsData]);

  // Build a map of setName → set metadata from the local dataset
  const setMetaMap = useMemo(() => {
    const map: Record<string, { id: string; name: string; series: string; printedTotal: number; total: number; releaseDate: string; images: { symbol: string; logo: string } }> = {};
    for (const s of allSets ?? []) {
      map[s.name] = s;
    }
    return map;
  }, [allSets]);

  // Merge: only show sets the user has cards from
  const userSets = useMemo(() => {
    return Object.entries(setCountMap)
      .map(([setName, owned]) => {
        const meta = setMetaMap[setName];
        return {
          setName,
          owned,
          total: meta?.printedTotal ?? meta?.total ?? 0,
          series: meta?.series ?? "",
          releaseDate: meta?.releaseDate ?? "",
          symbolUrl: meta?.images?.symbol ?? "",
          setId: meta?.id ?? "",
        };
      })
      .sort((a, b) => {
        // Sort by release date descending (newest first)
        if (a.releaseDate && b.releaseDate) return b.releaseDate.localeCompare(a.releaseDate);
        return a.setName.localeCompare(b.setName);
      });
  }, [setCountMap, setMetaMap]);

  const filtered = useMemo(() => {
    if (!search.trim()) return userSets;
    const q = search.toLowerCase();
    return userSets.filter(
      (s) => s.setName.toLowerCase().includes(q) || s.series.toLowerCase().includes(q)
    );
  }, [userSets, search]);

  const totalOwned = userSets.reduce((s, x) => s + x.owned, 0);
  const pokemonCards = allCardsData?.cards?.filter((c) => c.category === "pokemon").length ?? 0;

  return (
    <div className="container py-5 pb-24 space-y-5">
      {/* Header */}
      <div className="pt-1">
        <h1 className="text-[22px] font-bold text-gray-900">Set Tracker</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          {pokemonCards} Pokémon card{pokemonCards !== 1 ? "s" : ""} across {userSets.length} set{userSets.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search sets…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 bg-white border-gray-100"
        />
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-[76px] rounded-xl bg-gray-100" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && userSets.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-green-50 flex items-center justify-center mb-4">
            <Layers className="w-7 h-7 text-green-600" />
          </div>
          <p className="text-base font-semibold text-gray-900">No Pokémon sets yet</p>
          <p className="text-sm text-gray-500 mt-1 mb-5">Add Pokémon cards to your collection to track set completion</p>
          <Link href="/cards/new">
            <button className="px-5 py-2.5 rounded-xl bg-green-700 text-white text-sm font-semibold hover:bg-green-800 transition-colors">
              Add a Card
            </button>
          </Link>
        </div>
      )}

      {/* Set list */}
      {!isLoading && filtered.length > 0 && (
        <div className="space-y-2.5">
          {filtered.map((s) => {
            const pct = s.total > 0 ? Math.round((s.owned / s.total) * 100) : null;
            const complete = pct === 100;
            return (
              <Link
                key={s.setName}
                href={`/collection?setName=${encodeURIComponent(s.setName)}&category=pokemon`}
              >
                <div className="bg-white border border-gray-100 rounded-xl px-4 py-3 flex items-center gap-3 hover:border-gray-200 transition-all active:scale-[0.99]">
                  {/* Set symbol */}
                  {s.symbolUrl ? (
                    <img
                      src={s.symbolUrl}
                      alt=""
                      className="w-8 h-8 object-contain flex-shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-yellow-50 flex items-center justify-center flex-shrink-0">
                      <span className="text-yellow-500 text-xs font-bold">P</span>
                    </div>
                  )}

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-semibold text-gray-900 truncate">{s.setName}</p>
                      <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                        {complete && (
                          <span className="text-[10px] font-bold text-green-700 bg-green-50 px-1.5 py-0.5 rounded-full">
                            Complete!
                          </span>
                        )}
                        <span className="text-xs font-semibold text-gray-700">
                          {s.owned}{s.total > 0 ? `/${s.total}` : ""}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
                      </div>
                    </div>
                    {s.total > 0 && <ProgressBar value={s.owned} max={s.total} />}
                    <p className="text-[10px] text-gray-400 mt-1">
                      {s.series}{s.releaseDate ? ` · ${s.releaseDate.slice(0, 4)}` : ""}
                      {pct !== null ? ` · ${pct}%` : ""}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* No results from search */}
      {!isLoading && userSets.length > 0 && filtered.length === 0 && (
        <p className="text-center text-sm text-gray-400 py-8">No sets match "{search}"</p>
      )}
    </div>
  );
}
