import { trpc } from "@/lib/trpc";
import { CARD_CATEGORIES, CARD_CONDITIONS, CARD_STATUSES } from "@shared/types";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useLocation, useParams } from "wouter";
import { toast } from "sonner";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ArrowLeft,
  Edit,
  Trash2,
  Award,
  Star,
  Pen,
  Package,
  TrendingUp,
  Search,
  Loader2,
  ExternalLink,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CATEGORY_BADGE_CLASS: Record<string, string> = {
  pokemon: "badge-pokemon",
  soccer: "badge-soccer",
  basketball: "badge-basketball",
  football: "badge-football",
  other: "badge-other",
};

function InfoRow({ label, value }: { label: string; value?: string | null | boolean }) {
  if (value == null || value === "" || value === false) return null;
  return (
    <div className="flex items-start justify-between py-2.5 border-b border-gray-100 last:border-0">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs font-medium text-gray-900 text-right max-w-[60%]">
        {typeof value === "boolean" ? "Yes" : value}
      </span>
    </div>
  );
}

// ---- Price History Chart ----
function PriceHistoryChart({ cardId }: { cardId: number }) {
  const { data: history, isLoading } = trpc.cards.priceHistory.list.useQuery({ cardId });
  const addMutation = trpc.cards.priceHistory.add.useMutation();
  const utils = trpc.useUtils();
  const [addOpen, setAddOpen] = useState(false);
  const [newValue, setNewValue] = useState("");
  const [newNote, setNewNote] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleAdd() {
    if (!newValue || isNaN(parseFloat(newValue))) {
      toast.error("Enter a valid price");
      return;
    }
    setSaving(true);
    try {
      await addMutation.mutateAsync({
        cardId,
        value: newValue,
        source: "manual",
        notes: newNote.trim() || undefined,
      });
      await utils.cards.priceHistory.list.invalidate({ cardId });
      await utils.cards.get.invalidate({ id: cardId });
      toast.success("Price recorded!");
      setNewValue("");
      setNewNote("");
      setAddOpen(false);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to save price");
    } finally {
      setSaving(false);
    }
  }

  const chartData = (history ?? []).map((h) => ({
    date: new Date(h.recordedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    value: parseFloat(String(h.value)),
    source: h.source,
  }));

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-green-50 flex items-center justify-center">
            <TrendingUp className="w-3.5 h-3.5 text-green-700" />
          </div>
          <p className="text-sm font-semibold text-gray-900">Price History</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs gap-1 border-gray-100 text-gray-600 hover:border-green-300 hover:text-green-800"
          onClick={() => setAddOpen(true)}
        >
          <Plus className="w-3 h-3" /> Log Price
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-32 rounded-xl" />
      ) : chartData.length === 0 ? (
        <div className="h-24 flex flex-col items-center justify-center text-center">
          <p className="text-xs text-gray-400">No price history yet</p>
          <p className="text-[10px] text-gray-300 mt-0.5">Log a price or update the card value to start tracking</p>
        </div>
      ) : (
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 9, fill: "#9ca3af" }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 9, fill: "#9ca3af" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `$${v}`}
              />
              <Tooltip
                contentStyle={{
                  background: "#ffffff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                  fontSize: "11px",
                  color: "#111827",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                }}
                formatter={(val: number) => [`$${val.toFixed(2)}`, "Value"]}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#f97316"
                strokeWidth={2}
                dot={{ fill: "#f97316", r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Log price sheet */}
      <Sheet open={addOpen} onOpenChange={(v) => !v && setAddOpen(false)}>
        <SheetContent side="bottom" className="rounded-t-2xl bg-white">
          <SheetHeader className="pb-4">
            <SheetTitle className="text-gray-900">Log Current Price</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 pb-6">
            <p className="text-xs text-gray-500">Enter the current market value to add a data point to the price history chart.</p>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">Price</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    placeholder="0.00"
                    className="pl-7 bg-white border-gray-100 focus:border-green-600"
                    autoFocus
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">Source <span className="font-normal text-gray-400">(optional)</span></label>
                <Input
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="e.g. eBay sold listing, local card show, TCGPlayer"
                  className="bg-white border-gray-100 focus:border-green-600"
                  onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                />
              </div>
              <Button
                onClick={handleAdd}
                disabled={saving}
                className="w-full gap-2 bg-green-700 hover:bg-green-800 text-white"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Log Price
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ---- PriceCharting Price Lookup ----
function PriceLookup({ card }: { card: any }) {
  // Build a smart default query based on card type
  const isPokemon = card.category === "pokemon";
  const defaultQuery = isPokemon
    ? [card.name, card.cardNumber ? `#${card.cardNumber}` : "", card.setName].filter(Boolean).join(" ").trim()
    : [card.player, card.year, card.setName, card.name].filter(Boolean).join(" ").trim();

  const [query, setQuery] = useState(defaultQuery);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [searched, setSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  // pendingLog: the price+label the user tapped Log on; null = no pending log
  const [pendingLog, setPendingLog] = useState<{ price: number; label: string } | null>(null);
  const [logNote, setLogNote] = useState("");
  const addMutation = trpc.cards.priceHistory.add.useMutation();
  const utils = trpc.useUtils();
  const { format: fmt } = useCurrency();

  async function handleGetValue() {
    setExpanded(true);
    await handleSearch();
  }

  async function handleSearch() {
    if (!query.trim()) return;
    setIsLoading(true);
    setResults([]);
    setErrorMsg(null);
    setSearched(false);
    try {
      const encoded = encodeURIComponent(JSON.stringify({ json: { query: query.trim() } }));
      const res = await fetch(`/api/trpc/cards.priceLookup?input=${encoded}`);
      const json = await res.json();
      const payload = Array.isArray(json) ? json[0] : json;
      if (payload?.error) {
        setErrorMsg(payload.error.message ?? "Price lookup failed");
      } else if (payload?.result?.data?.json?.results) {
        setResults(payload.result.data.json.results);
      } else {
        setErrorMsg("No results found");
      }
    } catch (err: any) {
      setErrorMsg(err?.message ?? "Network error");
    } finally {
      setIsLoading(false);
      setSearched(true);
    }
  }

  function handleLogClick(price: number, label: string) {
    setPendingLog({ price, label });
    setLogNote("");
  }

  async function handleConfirmLog() {
    if (!pendingLog) return;
    const baseNote = `PriceCharting: ${pendingLog.label}`;
    const fullNote = logNote.trim() ? `${baseNote} — ${logNote.trim()}` : baseNote;
    try {
      await addMutation.mutateAsync({
        cardId: card.id,
        value: String(pendingLog.price),
        source: "ebay_lookup",
        notes: fullNote,
      });
      await utils.cards.priceHistory.list.invalidate({ cardId: card.id });
      await utils.cards.get.invalidate({ id: card.id });
      toast.success(`Price ${fmt(pendingLog.price)} logged!`);
      setPendingLog(null);
      setLogNote("");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to save price");
    }
  }

  return (
    <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
      {/* Collapsed: single Get Value button */}
      {!expanded ? (
        <button
          onClick={handleGetValue}
          disabled={isLoading}
          className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-green-50 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-green-700" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-gray-900">Get Current Value</p>
              <p className="text-[10px] text-gray-400">Tap to look up via PriceCharting</p>
            </div>
          </div>
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-green-700" />
          ) : (
            <Search className="w-4 h-4 text-gray-400" />
          )}
        </button>
      ) : (
      <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
            <Search className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">Price Lookup</p>
            <p className="text-[10px] text-gray-400">via PriceCharting</p>
          </div>
        </div>
        <button onClick={() => { setExpanded(false); setResults([]); setSearched(false); setErrorMsg(null); }} className="text-xs text-gray-400 hover:text-gray-600">Close</button>
      </div>

      <div className="flex gap-2">
        <Input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setResults([]); setErrorMsg(null); setSearched(false); }}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          placeholder={isPokemon ? "e.g. Charizard Base Set #4" : "e.g. Messi 2021 Topps Chrome"}
          className="bg-gray-50 border-gray-100 text-sm h-9 focus:border-green-600"
        />
        <Button
          size="sm"
          className="h-9 px-3 gap-1.5 flex-shrink-0 bg-green-700 hover:bg-green-800 text-white"
          onClick={handleSearch}
          disabled={isLoading || !query.trim()}
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </Button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3">
          <p className="text-xs text-red-600">{errorMsg}</p>
        </div>
      )}

      {searched && results.length === 0 && !errorMsg && (
        <p className="text-xs text-gray-400 text-center py-2">No results found. Try a shorter or different search.</p>
      )}

      {results.length > 0 && (
        <div className="space-y-3">
          {results.map((item: any, i: number) => {
            const prices = item.prices ?? {};
            const priceEntries = [
              { label: "Ungraded", value: prices.ungraded },
              { label: "PSA 9", value: prices.psa9 },
              { label: "PSA 10", value: prices.psa10 },
              { label: "BGS 10", value: prices.bgs10 },
              { label: "CGC 10", value: prices.cgc10 },
              { label: "SGC 10", value: prices.sgc10 },
            ].filter((e) => e.value != null && e.value > 0);

            return (
              <div key={i} className="bg-gray-50 rounded-xl border border-gray-100 overflow-hidden">
                {/* Card header */}
                <div className="flex items-start justify-between gap-2 px-3 pt-3 pb-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-900 leading-tight">{item.name}</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">{item.consoleName}</p>
                  </div>
                  {item.url && (
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex-shrink-0 text-gray-400 hover:text-green-700 transition-colors" title="View on PriceCharting">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {priceEntries.length > 0 ? (
                  <div className="divide-y divide-gray-100">
                    {priceEntries.map((entry) => {
                      const entryKey = `${i}-${entry.label}`;
                      const isPending = pendingLog?.label === `${item.name} — ${entry.label}`;
                      return (
                        <div key={entry.label}>
                          <div className="flex items-center justify-between px-3 py-2.5 bg-white">
                            <span className="text-xs text-gray-600 font-medium">{entry.label}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-gray-900">{fmt(entry.value!)}</span>
                              <button
                                onClick={() => isPending ? setPendingLog(null) : handleLogClick(entry.value!, `${item.name} — ${entry.label}`)}
                                disabled={addMutation.isPending}
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors disabled:opacity-50 ${
                                  isPending
                                    ? "bg-gray-200 text-gray-600 hover:bg-gray-300"
                                    : "bg-green-700 hover:bg-green-800 text-white"
                                }`}
                              >
                                <Plus className="w-3 h-3" />
                                {isPending ? "Cancel" : "Log"}
                              </button>
                            </div>
                          </div>
                          {isPending && (
                            <div className="px-3 pb-3 pt-1 bg-green-50 border-t border-green-100 space-y-2">
                              <p className="text-[10px] text-green-800 font-medium">Logging {fmt(entry.value!)} — {entry.label}</p>
                              <Input
                                value={logNote}
                                onChange={(e) => setLogNote(e.target.value)}
                                placeholder="Where did you find this price? (optional)"
                                className="h-8 text-xs bg-white border-green-200 focus:border-green-600 placeholder:text-gray-400"
                                onKeyDown={(e) => e.key === "Enter" && handleConfirmLog()}
                                autoFocus
                              />
                              <button
                                onClick={handleConfirmLog}
                                disabled={addMutation.isPending}
                                className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-green-700 hover:bg-green-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                              >
                                {addMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                                Confirm & Log Price
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="px-3 pb-3 space-y-2">
                    <p className="text-[10px] text-gray-400">No price data available yet.</p>
                    <div className="flex flex-col gap-1.5">
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-[10px] text-green-700 hover:text-green-800 font-medium"
                        >
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                          View on PriceCharting
                        </a>
                      )}
                      <a
                        href={`https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(item.name + ' ' + (item.consoleName ?? ''))}&LH_Sold=1&LH_Complete=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-[10px] text-amber-600 hover:text-amber-700 font-medium"
                      >
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                        Search eBay sold listings
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      </div>
      )}
    </div>
  );
}

// ---- Main Detail Page ----
export default function CardDetailPage() {
  const params = useParams<{ id: string }>();
  const cardId = parseInt(params.id);
  const [, navigate] = useLocation();
  const { format: formatCurrency } = useCurrency();

  const utils = trpc.useUtils();
  const { data: card, isLoading } = trpc.cards.get.useQuery({ id: cardId });
  const [showBack, setShowBack] = useState(false);
  const deleteMutation = trpc.cards.delete.useMutation({
    onSuccess: async () => {
      await utils.cards.list.invalidate();
      await utils.cards.stats.invalidate();
      toast.success("Card deleted");
      navigate("/collection");
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="container py-4 space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="aspect-[3/4] max-w-[200px] mx-auto rounded-xl" />
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 rounded-xl" />)}
      </div>
    );
  }

  if (!card) {
    return (
      <div className="container py-4 text-center">
        <p className="text-gray-400">Card not found</p>
        <Button variant="link" className="text-green-700" onClick={() => navigate("/collection")}>Back to collection</Button>
      </div>
    );
  }

  const catInfo = CARD_CATEGORIES.find((c) => c.value === card.category);
  const condInfo = CARD_CONDITIONS.find((c) => c.value === card.condition);
  const statusInfo = CARD_STATUSES.find((s) => s.value === card.status);

  const purchasePrice = parseFloat(String(card.purchasePrice ?? "0")) || 0;
  const currentValue = parseFloat(String(card.currentValue ?? "0")) || 0;
  const pl = currentValue - purchasePrice;
  const plPct = purchasePrice > 0 ? ((pl / purchasePrice) * 100).toFixed(1) : null;
  const imageBackUrl = (card as any).imageBackUrl as string | null | undefined;
  return (
    <div className="container py-4 pb-8 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1 as any)}
          className="w-8 h-8 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs border-gray-100 text-gray-700 hover:border-green-300 hover:text-green-800"
            onClick={() => navigate(`/cards/${card.id}/edit`)}
          >
            <Edit className="w-3.5 h-3.5" /> Edit
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs border-red-200 text-red-500 hover:bg-red-50">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-white">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-gray-900">Delete card?</AlertDialogTitle>
                <AlertDialogDescription className="text-gray-500">
                  This will permanently remove "{card.name}" from your collection.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-gray-100">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-red-500 hover:bg-red-600 text-white"
                  onClick={() => deleteMutation.mutate({ id: card.id })}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Card image with 3D flip */}
      <div className="flex flex-col items-center gap-2">
        <div
          className="w-44 aspect-[3/4] cursor-pointer select-none"
          style={{ perspective: "1000px" }}
          onClick={() => imageBackUrl && setShowBack((s) => !s)}
          title={imageBackUrl ? (showBack ? "Tap to see front" : "Tap to flip") : undefined}
        >
          <div
            className="relative w-full h-full"
            style={{
              transformStyle: "preserve-3d",
              transition: "transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)",
              transform: showBack ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
          >
            {/* Front face */}
            <div
              className="absolute inset-0 rounded-xl overflow-hidden bg-white border border-gray-100 shadow-lg"
              style={{ backfaceVisibility: "hidden" }}
            >
              {card.imageUrl ? (
                <img src={card.imageUrl} alt={card.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-gray-200">
                  <span className="text-4xl">{catInfo?.emoji ?? "📦"}</span>
                </div>
              )}
            </div>
            {/* Back face */}
            <div
              className="absolute inset-0 rounded-xl overflow-hidden bg-white border border-gray-100 shadow-lg"
              style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
            >
              {imageBackUrl ? (
                <img src={imageBackUrl} alt={`${card.name} back`} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-gray-200">
                  <span className="text-4xl">🔄</span>
                </div>
              )}
            </div>
          </div>
        </div>
        {imageBackUrl && (
          <button
            type="button"
            onClick={() => setShowBack((s) => !s)}
            className="flex items-center gap-1.5 text-[11px] text-gray-400 hover:text-green-700 transition-colors"
          >
            <span className="text-base">{showBack ? "⬆" : "⬇"}</span>
            {showBack ? "Show front" : "Show back"}
          </button>
        )}
      </div>

      {/* Title & badges */}
      <div className="text-center space-y-2">
        <h1 className="text-[20px] font-bold text-gray-900 leading-tight">{card.name}</h1>
        {card.player && <p className="text-sm text-gray-500">{card.player}{card.team ? ` · ${card.team}` : ""}</p>}
        <div className="flex items-center justify-center flex-wrap gap-2">
          <span className={cn("text-xs font-medium px-2 py-1 rounded-full border", CATEGORY_BADGE_CLASS[card.category])}>
            {catInfo?.emoji} {catInfo?.label}
          </span>
          {card.isGraded && card.gradeValue && (
            <span className="text-xs font-bold px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
              <Award className="w-3 h-3" /> {card.gradeCompany} {card.gradeValue}
            </span>
          )}
          {card.isRookie && (
            <span className="text-xs font-bold px-2 py-1 rounded-full bg-yellow-50 text-yellow-700 border border-yellow-200 flex items-center gap-1">
              <Star className="w-3 h-3" /> Rookie
            </span>
          )}
          {card.isAutograph && (
            <span className="text-xs font-bold px-2 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
              <Pen className="w-3 h-3" /> Auto
            </span>
          )}
          {card.isPatch && (
            <span className="text-xs font-bold px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
              <Package className="w-3 h-3" /> Patch
            </span>
          )}
        </div>
      </div>

      {/* Value summary */}
      {(currentValue > 0 || purchasePrice > 0) && (
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white border border-gray-100 rounded-xl p-3 text-center shadow-sm">
            <p className="text-[10px] text-gray-400 mb-1">Paid</p>
            <p className="text-sm font-bold text-gray-900">{formatCurrency(card.purchasePrice)}</p>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl p-3 text-center shadow-sm">
            <p className="text-[10px] text-gray-400 mb-1">Value</p>
            <p className="text-sm font-bold text-green-600">{formatCurrency(card.currentValue)}</p>
          </div>
          <div className={cn("border rounded-xl p-3 text-center shadow-sm", pl >= 0 ? "bg-emerald-50 border-emerald-200" : "bg-red-50 border-red-200")}>
            <p className="text-[10px] text-gray-400 mb-1">P&L</p>
            <p className={cn("text-sm font-bold", pl >= 0 ? "text-emerald-600" : "text-red-600")}>
              {pl >= 0 ? "+" : ""}{formatCurrency(pl)}
              {plPct && <span className="text-[10px] block">{pl >= 0 ? "+" : ""}{plPct}%</span>}
            </p>
          </div>
        </div>
      )}

      {/* PSA Cert Number — simple verify link (no API lookup) */}
      {card.isGraded && card.certNumber && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-amber-800">Cert #{card.certNumber}</p>
              <p className="text-[10px] text-amber-600">{card.gradeCompany} graded card</p>
            </div>
          </div>
          <a
            href={`https://www.psacard.com/cert/${card.certNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 border border-amber-300 text-amber-700 text-xs font-semibold rounded-lg hover:bg-amber-200 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Verify
          </a>
        </div>
      )}

      {/* Price History Chart */}
      <PriceHistoryChart cardId={card.id} />

      {/* Price Lookup */}
      <PriceLookup card={card} />

      {/* Details */}
      <div className="bg-white border border-gray-100 rounded-xl px-4 py-1 shadow-sm">
        <InfoRow label="Status" value={statusInfo?.label} />
        <InfoRow label="Set" value={card.setName} />
        <InfoRow label="Card Number" value={card.cardNumber} />
        <InfoRow label="Year" value={card.year} />
        <InfoRow label="Parallel" value={card.parallel} />
        <InfoRow label="Numbered Card" value={card.serialNumber} />
        <InfoRow label="Condition" value={condInfo?.label} />
        <InfoRow label="Purchase Date" value={card.purchaseDate ? new Date(card.purchaseDate).toLocaleDateString() : null} />
        {card.isGraded && card.certNumber && (
          <InfoRow label="Cert Number" value={card.certNumber} />
        )}
      </div>

      {/* Notes */}
      {card.notes && (
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-[10px] text-gray-400 mb-1.5 font-semibold uppercase tracking-widest">Notes</p>
          <p className="text-sm text-gray-700 leading-relaxed">{card.notes}</p>
        </div>
      )}
    </div>
  );
}
