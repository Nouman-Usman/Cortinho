import { trpc } from "@/lib/trpc";
import { CARD_CATEGORIES } from "@shared/types";
import { Search, SlidersHorizontal, Plus, Tag, ChevronDown, ChevronUp, Package } from "lucide-react";
import { useState, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import CardGrid from "@/components/CardGrid";
import FilterSheet from "@/components/FilterSheet";
import { useCurrency } from "@/contexts/CurrencyContext";

const STATUS_TABS = [
  { value: "collection", label: "Collection" },
  { value: "for_sale", label: "For Sale", isForSale: true },
  { value: "sold", label: "Sold" },
  { value: "traded", label: "Traded" },
  { value: "draft", label: "Drafts", isDraft: true },
  { value: "all", label: "All" },
] as const;

type StatusTab = typeof STATUS_TABS[number]["value"];

const CATEGORY_COLORS: Record<string, string> = {
  pokemon: "#F5C800",
  soccer: "#006400",
  basketball: "#009DC4",
  football: "#228B22",
  other: "#a855f7",
};

export default function CollectionPage() {
  const { format: fmt } = useCurrency();
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [statusTab, setStatusTab] = useState<StatusTab>("collection");
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [filterRookie, setFilterRookie] = useState(false);
  const [filterAuto, setFilterAuto] = useState(false);
  const [filterSlabs, setFilterSlabs] = useState(false);
  const [filterSealed, setFilterSealed] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);

  // Fetch all matching cards for summary aggregation
  const { data: summaryData } = trpc.cards.list.useQuery({
    search: search || undefined,
    category: (category !== "all" ? category : undefined) as any,
    status: (statusTab !== "all" ? statusTab : undefined) as any,
    sortBy: "createdAt" as any,
    sortDir: "desc",
    page: 1,
    limit: 9999,
    isRookie: filterRookie || undefined,
    isAutograph: filterAuto || undefined,
    isGraded: filterSlabs || undefined,
  }, { enabled: !filterSealed });

  // Fetch paginated cards for display
  const { data, isLoading, refetch } = trpc.cards.list.useQuery({
    search: search || undefined,
    category: (category !== "all" ? category : undefined) as any,
    status: (statusTab !== "all" ? statusTab : undefined) as any,
    sortBy: sortBy as any,
    sortDir,
    page,
    limit: 20,
    isRookie: filterRookie || undefined,
    isAutograph: filterAuto || undefined,
    isGraded: filterSlabs || undefined,
  }, { enabled: !filterSealed });

  // Fetch sealed products
  const { data: sealedData, isLoading: sealedLoading } = trpc.sealed.list.useQuery({
    search: search || undefined,
    category: (category !== "all" ? category : undefined) as any,
    status: statusTab === "collection" || statusTab === "for_sale" || statusTab === "sold"
      ? (statusTab as any)
      : undefined,
    page: 1,
    limit: 9999,
  }, { enabled: filterSealed || true }); // always fetch for summary

  // Sealed stats
  const { data: sealedStats } = trpc.sealed.stats.useQuery();

  // Compute combined summary
  const summary = useMemo(() => {
    const allCards = summaryData?.cards ?? [];
    const totalCardValue = allCards.reduce((s, c) => s + Number(c.currentValue ?? 0), 0);
    const totalCardCost = allCards.reduce((s, c) => s + Number(c.purchasePrice ?? 0), 0);

    const slabCards = allCards.filter((c) => (c as any).isGraded);
    const rawCards = allCards.filter((c) => !(c as any).isGraded);
    const slabValue = slabCards.reduce((s, c) => s + Number(c.currentValue ?? 0), 0);
    const rawValue = rawCards.reduce((s, c) => s + Number(c.currentValue ?? 0), 0);

    const sealedValue = sealedStats?.totalValue ?? 0;
    const sealedCost = sealedStats?.totalCost ?? 0;
    const sealedCount = sealedStats?.count ?? 0;

    const totalValue = totalCardValue + sealedValue;
    const totalCost = totalCardCost + sealedCost;
    const pl = totalValue - totalCost;

    // Value by category (cards only for now)
    const byCat: Record<string, { count: number; value: number; slabCount: number; slabValue: number; sealedCount: number; sealedValue: number }> = {};
    for (const c of allCards) {
      const cat = c.category ?? "other";
      if (!byCat[cat]) byCat[cat] = { count: 0, value: 0, slabCount: 0, slabValue: 0, sealedCount: 0, sealedValue: 0 };
      byCat[cat].count += 1;
      byCat[cat].value += Number(c.currentValue ?? 0);
      if ((c as any).isGraded) {
        byCat[cat].slabCount += 1;
        byCat[cat].slabValue += Number(c.currentValue ?? 0);
      }
    }
    // Merge sealed stats by category
    for (const [cat, info] of Object.entries(sealedStats?.byCat ?? {})) {
      if (!byCat[cat]) byCat[cat] = { count: 0, value: 0, slabCount: 0, slabValue: 0, sealedCount: 0, sealedValue: 0 };
      byCat[cat].sealedCount += info.count;
      byCat[cat].sealedValue += info.value;
      byCat[cat].value += info.value;
    }

    return {
      count: allCards.length,
      totalValue,
      totalCost,
      pl,
      slabCount: slabCards.length,
      rawCount: rawCards.length,
      slabValue,
      rawValue,
      sealedCount,
      sealedValue,
      byCat,
    };
  }, [summaryData, sealedStats]);

  // Decide what to show in the grid
  const showSealedGrid = filterSealed;
  const sealedItems = sealedData?.items ?? [];

  return (
    <div className="container py-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Collection</h1>
          <p className="text-xs text-gray-500">
            {filterSealed
              ? `${sealedItems.length} sealed product${sealedItems.length !== 1 ? "s" : ""}`
              : `${data?.total ?? 0} cards`}
          </p>
        </div>
        <div className="flex gap-2">
          {filterSealed ? (
            <Link href="/sealed/new">
              <Button size="sm" className="h-8 gap-1.5 text-xs bg-purple-600 hover:bg-purple-700 text-white">
                <Plus className="w-3.5 h-3.5" /> Add Sealed
              </Button>
            </Link>
          ) : (
            <Link href="/cards/new">
              <Button size="sm" className="h-8 gap-1.5 text-xs bg-green-700 hover:bg-green-800 text-white">
                <Plus className="w-3.5 h-3.5" /> Add Card
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* ── Summary bar ── */}
      {(summary.count > 0 || summary.sealedCount > 0) && (
        <div className="space-y-2">
          {/* Top 3 stats */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-white border border-gray-100 rounded-xl p-3 text-center">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Items</p>
              <p className="text-lg font-bold text-gray-900">{summary.count + summary.sealedCount}</p>
            </div>
            <div className="bg-white border border-gray-100 rounded-xl p-3 text-center">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Value</p>
              <p className="text-lg font-bold text-gray-900">{fmt(summary.totalValue)}</p>
            </div>
            <div className="bg-white border border-gray-100 rounded-xl p-3 text-center">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-0.5">P&amp;L</p>
              <p className={`text-lg font-bold ${summary.pl >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                {summary.pl >= 0 ? "+" : ""}{fmt(summary.pl)}
              </p>
            </div>
          </div>

          {/* Slabs / Raw / Sealed quick stats */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-white border border-gray-100 rounded-xl p-3 flex flex-col gap-0.5">
              <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center mb-1">
                <span className="text-blue-600 text-[9px] font-bold">PSA</span>
              </div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Slabs</p>
              <p className="text-sm font-bold text-gray-900">{summary.slabCount}</p>
              <p className="text-[10px] text-gray-400">{fmt(summary.slabValue)}</p>
            </div>
            <div className="bg-white border border-gray-100 rounded-xl p-3 flex flex-col gap-0.5">
              <div className="w-6 h-6 rounded-md bg-gray-100 flex items-center justify-center mb-1">
                <span className="text-gray-500 text-[9px] font-bold">RAW</span>
              </div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Raw</p>
              <p className="text-sm font-bold text-gray-900">{summary.rawCount}</p>
              <p className="text-[10px] text-gray-400">{fmt(summary.rawValue)}</p>
            </div>
            <div className="bg-white border border-gray-100 rounded-xl p-3 flex flex-col gap-0.5">
              <div className="w-6 h-6 rounded-md bg-purple-50 flex items-center justify-center mb-1">
                <Package className="w-3.5 h-3.5 text-purple-600" />
              </div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Sealed</p>
              <p className="text-sm font-bold text-gray-900">{summary.sealedCount}</p>
              <p className="text-[10px] text-gray-400">{fmt(summary.sealedValue)}</p>
            </div>
          </div>

          {/* Expandable breakdown by category */}
          <button
            type="button"
            onClick={() => setShowBreakdown((v) => !v)}
            className="w-full flex items-center justify-between px-3 py-2 bg-white border border-gray-100 rounded-xl text-xs text-gray-500 hover:border-gray-200 transition-all"
          >
            <span className="font-medium text-gray-600">Value by category</span>
            {showBreakdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showBreakdown && (
            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
              {Object.entries(summary.byCat)
                .sort(([, a], [, b]) => b.value - a.value)
                .map(([cat, info]) => {
                  const catMeta = CARD_CATEGORIES.find((c) => c.value === cat);
                  const color = CATEGORY_COLORS[cat] ?? "#888";
                  const pct = summary.totalValue > 0 ? (info.value / summary.totalValue) * 100 : 0;
                  return (
                    <div key={cat} className="px-4 py-3 border-b border-gray-50 last:border-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
                          <span className="text-xs font-medium text-gray-700">
                            {catMeta?.emoji} {catMeta?.label ?? cat}
                          </span>
                          <span className="text-[10px] text-gray-400">{info.count} cards</span>
                        </div>
                        <span className="text-xs font-semibold text-gray-900">{fmt(info.value)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color, opacity: 0.7 }} />
                        </div>
                        <span className="text-[10px] text-gray-400 flex-shrink-0">
                          {[
                            info.slabCount > 0 ? `${info.slabCount} slab${info.slabCount !== 1 ? "s" : ""}` : null,
                            info.sealedCount > 0 ? `${info.sealedCount} sealed` : null,
                          ].filter(Boolean).join(" · ") || "all raw"}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* Status tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setStatusTab(tab.value); setPage(1); }}
            className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
              statusTab === tab.value
                ? "isDraft" in tab && tab.isDraft
                  ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                  : "isForSale" in tab && tab.isForSale
                    ? "bg-green-500 text-white border-green-500 shadow-sm"
                    : "bg-green-700 text-white border-green-700 shadow-sm"
                : "isDraft" in tab && tab.isDraft
                  ? "bg-amber-50 border-amber-200 text-amber-700"
                  : "isForSale" in tab && tab.isForSale
                    ? "bg-green-50 border-green-200 text-green-700"
                    : "bg-white border-gray-100 text-gray-600 hover:border-gray-200"
            }`}
          >
            {"isForSale" in tab && tab.isForSale && <Tag className="w-3 h-3" />}
            {"isDraft" in tab && tab.isDraft && <span className="text-[10px]">✏️</span>}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search + filter */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 h-9 bg-white border-gray-100 text-gray-900 placeholder:text-gray-400 focus:border-green-600 focus:ring-green-600"
          />
        </div>
        {!filterSealed && (
          <Button
            variant="outline"
            size="sm"
            className="h-9 px-3 border-gray-100 text-gray-600 hover:border-gray-200 hover:bg-gray-50"
            onClick={() => setFilterOpen(true)}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Attribute filter pills */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => { setFilterRookie((v) => !v); setFilterSealed(false); setPage(1); }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
            filterRookie
              ? "bg-yellow-400 text-black border-yellow-400 shadow-sm"
              : "bg-white border-gray-100 text-gray-600 hover:border-gray-200"
          }`}
        >
          ⭐ Rookie
        </button>
        <button
          onClick={() => { setFilterAuto((v) => !v); setFilterSealed(false); setPage(1); }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
            filterAuto
              ? "bg-purple-500 text-white border-purple-500 shadow-sm"
              : "bg-white border-gray-100 text-gray-600 hover:border-gray-200"
          }`}
        >
          ✍️ Auto
        </button>
        <button
          onClick={() => { setFilterSlabs((v) => !v); setFilterSealed(false); setPage(1); }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
            filterSlabs
              ? "bg-blue-600 text-white border-blue-600 shadow-sm"
              : "bg-white border-gray-100 text-gray-600 hover:border-gray-200"
          }`}
        >
          🏆 Slabs
        </button>
        <button
          onClick={() => {
            const next = !filterSealed;
            setFilterSealed(next);
            if (next) { setFilterRookie(false); setFilterAuto(false); setFilterSlabs(false); }
            setPage(1);
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
            filterSealed
              ? "bg-purple-600 text-white border-purple-600 shadow-sm"
              : "bg-white border-gray-100 text-gray-600 hover:border-gray-200"
          }`}
        >
          📦 Sealed
        </button>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
        <button
          onClick={() => { setCategory("all"); setPage(1); }}
          className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
            category === "all"
              ? "bg-gray-900 text-white border-gray-900"
              : "bg-white border-gray-100 text-gray-600 hover:border-gray-200"
          }`}
        >
          All
        </button>
        {CARD_CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => { setCategory(cat.value); setPage(1); }}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
              category === cat.value
                ? "bg-gray-900 text-white border-gray-900"
                : "bg-white border-gray-100 text-gray-600 hover:border-gray-200"
            }`}
          >
            <span>{cat.emoji}</span>
            {cat.label}
          </button>
        ))}
      </div>

      {/* ── Sealed grid ── */}
      {showSealedGrid ? (
        <div>
          {sealedLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : sealedItems.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <Package className="w-12 h-12 text-gray-200" />
              <p className="text-sm font-medium text-gray-500">No sealed products yet</p>
              <p className="text-xs text-gray-400">Add booster boxes, ETBs, tins and more</p>
              <Link href="/sealed/new">
                <Button size="sm" className="mt-2 bg-purple-600 hover:bg-purple-700 text-white gap-1.5">
                  <Plus className="w-3.5 h-3.5" /> Add Sealed Product
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {sealedItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-gray-100 overflow-hidden cursor-pointer hover:border-gray-200 transition-all active:scale-[0.98]"
                  onClick={() => navigate(`/sealed/${item.id}`)}
                >
                  <div className="aspect-[4/3] bg-gray-50 flex items-center justify-center overflow-hidden">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                    ) : (
                      <Package className="w-10 h-10 text-gray-200" />
                    )}
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-semibold text-gray-900 truncate">{item.name}</p>
                    {item.productType && (
                      <p className="text-[10px] text-gray-400 truncate">{item.productType}</p>
                    )}
                    <p className="text-xs font-bold text-green-700 mt-1">
                      {item.currentValue ? `$${Number(item.currentValue).toFixed(2)}` : "—"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Card grid */}
          <CardGrid
            cards={data?.cards ?? []}
            isLoading={isLoading}
            onRefetch={refetch}
          />

          {/* Pagination */}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="h-8 text-xs border-gray-100"
              >
                Previous
              </Button>
              <span className="text-xs text-gray-500">
                {page} / {data.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 text-xs border-gray-100"
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={(by: string, dir: "asc" | "desc") => { setSortBy(by); setSortDir(dir); setPage(1); }}
      />
    </div>
  );
}
