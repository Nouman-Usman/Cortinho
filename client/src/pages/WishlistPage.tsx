import { trpc } from "@/lib/trpc";
import { CARD_CATEGORIES } from "@shared/types";
import { useState } from "react";
import { Link } from "wouter";
import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import CardGrid from "@/components/CardGrid";

export default function WishlistPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, refetch } = trpc.cards.list.useQuery({
    search: search || undefined,
    category: (category as any) || undefined,
    status: "wishlist",
    sortBy: "createdAt",
    sortDir: "desc",
    page,
    limit: 20,
  });

  return (
    <div className="container py-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Wishlist</h1>
          <p className="text-xs text-gray-500">{data?.total ?? 0} cards wanted</p>
        </div>
        <Link href="/cards/new">
          <Button size="sm" className="h-8 gap-1.5 text-xs bg-green-700 hover:bg-green-800 text-white">
            <Plus className="w-3.5 h-3.5" /> Add
          </Button>
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search wishlist..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="pl-9 h-9 bg-white border-gray-100 focus:border-green-600 focus:ring-green-600"
        />
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
        <button
          onClick={() => { setCategory("all"); setPage(1); }}
          className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
            category === "all"
              ? "bg-green-700 text-white border-green-700 shadow-sm"
              : "bg-white border-gray-100 text-gray-600 hover:border-gray-200"
          }`}
        >
          All
        </button>
        {CARD_CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => { setCategory(cat.value); setPage(1); }}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
              category === cat.value
                ? "bg-green-700 text-white border-green-700 shadow-sm"
                : "bg-white border-gray-100 text-gray-600 hover:border-gray-200"
            }`}
          >
            <span>{cat.emoji}</span>
            {cat.label}
          </button>
        ))}
      </div>

      {/* Tip */}
      {!isLoading && data?.total === 0 && search === "" && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
          <p className="text-sm font-medium text-gray-900 mb-1">💡 How to use the Wishlist</p>
          <p className="text-xs text-gray-500">
            When adding a card, set its status to "Wishlist" to track cards you want to acquire.
          </p>
          <Link href="/cards/new">
            <Button size="sm" className="mt-3 h-8 text-xs bg-green-700 hover:bg-green-800 text-white">Add Wishlist Card</Button>
          </Link>
        </div>
      )}

      <CardGrid cards={data?.cards ?? []} isLoading={isLoading} onRefetch={refetch} />

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="h-8 text-xs border-gray-100 text-gray-700">Previous</Button>
          <span className="text-xs text-gray-400">{page} / {data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)} className="h-8 text-xs border-gray-100 text-gray-700">Next</Button>
        </div>
      )}
    </div>
  );
}
