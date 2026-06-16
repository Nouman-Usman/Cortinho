import { trpc } from "@/lib/trpc";
import { PLATFORMS } from "@shared/types";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  TrendingUp,
  ArrowLeftRight,
  Search,
  CheckCircle2,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

type OutboundType = "sell" | "trade";

const TYPE_CONFIG = {
  sell: {
    label: "Sell",
    icon: TrendingUp,
    color: "text-green-600",
    activeBg: "bg-green-50 border-green-200",
    newStatus: "sold" as const,
    verb: "Sold",
  },
  trade: {
    label: "Trade",
    icon: ArrowLeftRight,
    color: "text-blue-600",
    activeBg: "bg-blue-50 border-blue-200",
    newStatus: "traded" as const,
    verb: "Traded",
  },
};

interface CardRowProps {
  card: any;
  selected: boolean;
  onSelect: () => void;
}

function CardRow({ card, selected, onSelect }: CardRowProps) {
  const { format: formatCurrency } = useCurrency();
  const CATEGORY_EMOJI: Record<string, string> = {
    pokemon: "⚡",
    soccer: "⚽",
    basketball: "🏀",
    football: "🏈",
    other: "🃏",
  };

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all shadow-sm",
        selected
          ? "bg-green-50 border-green-300"
          : "bg-white border-gray-100 hover:border-green-200"
      )}
    >
      <div className="w-10 h-14 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 flex items-center justify-center">
        {card.imageUrl ? (
          <img src={card.imageUrl} alt={card.name} className="w-full h-full object-cover" />
        ) : (
          <span className="text-xl">{CATEGORY_EMOJI[card.category] ?? "🃏"}</span>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 truncate">{card.name}</p>
        <p className="text-xs text-gray-500 truncate">
          {[card.player, card.year, card.setName].filter(Boolean).join(" · ")}
        </p>
        {card.currentValue && (
          <p className="text-xs text-green-600 font-medium mt-0.5">
            {formatCurrency(card.currentValue)}
          </p>
        )}
      </div>

      <div className="flex-shrink-0">
        {selected ? (
          <CheckCircle2 className="w-5 h-5 text-green-700" />
        ) : (
          <ChevronRight className="w-4 h-4 text-gray-300" />
        )}
      </div>
    </button>
  );
}

export default function SellTradePage() {
  const [, navigate] = useLocation();
  const { format: formatCurrency } = useCurrency();

  const [step, setStep] = useState<"pick" | "details" | "done">("pick");
  const [type, setType] = useState<OutboundType>("sell");
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    price: "",
    platform: "",
    counterparty: "",
    tradedFor: "",
    notes: "",
    date: new Date().toISOString().split("T")[0],
  });

  const utils = trpc.useUtils();

  const { data: cardsData, isLoading: cardsLoading } = trpc.cards.list.useQuery({
    status: "collection",
    limit: 100,
    search: search || undefined,
  });

  const { data: forSaleData } = trpc.cards.list.useQuery({
    status: "for_sale",
    limit: 100,
    search: search || undefined,
  });

  const upsertCardMutation = trpc.cards.upsert.useMutation();
  const upsertTxMutation = trpc.cards.transactions.upsert.useMutation();

  const allCards = [
    ...(cardsData?.cards ?? []),
    ...(forSaleData?.cards ?? []),
  ];

  const selectedCard = allCards.find((c) => c.id === selectedCardId) ?? null;

  function setF<K extends keyof typeof form>(key: K, value: typeof form[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleConfirm() {
    if (!selectedCard) return;
    setSaving(true);
    try {
      const cfg = TYPE_CONFIG[type];

      await upsertCardMutation.mutateAsync({
        id: selectedCard.id,
        name: selectedCard.name,
        category: selectedCard.category as any,
        status: cfg.newStatus,
        player: selectedCard.player,
        team: selectedCard.team,
        year: selectedCard.year,
        setName: selectedCard.setName,
        cardNumber: selectedCard.cardNumber,
        parallel: selectedCard.parallel,
        serialNumber: selectedCard.serialNumber,
        condition: selectedCard.condition as any,
        purchasePrice: selectedCard.purchasePrice ? String(selectedCard.purchasePrice) : null,
        currentValue: selectedCard.currentValue ? String(selectedCard.currentValue) : null,
        isRookie: selectedCard.isRookie ?? false,
        isAutograph: selectedCard.isAutograph ?? false,
        isPatch: selectedCard.isPatch ?? false,
        isGraded: selectedCard.isGraded ?? false,
        gradeCompany: selectedCard.gradeCompany,
        gradeValue: selectedCard.gradeValue,
        imageUrl: selectedCard.imageUrl,
        imageKey: selectedCard.imageKey,
        notes: selectedCard.notes,
      });

      const txNotes =
        type === "trade"
          ? [form.tradedFor ? `Traded for: ${form.tradedFor}` : null, form.notes].filter(Boolean).join(" · ")
          : form.notes || null;

      await upsertTxMutation.mutateAsync({
        cardId: selectedCard.id,
        type,
        price: form.price || null,
        platform: form.platform || null,
        counterparty: form.counterparty || null,
        notes: txNotes || null,
        transactionDate: form.date || null,
      });

      await utils.cards.list.invalidate();
      await utils.cards.stats.invalidate();
      await utils.cards.transactions.list.invalidate();

      setStep("done");
      toast.success(`Card marked as ${cfg.verb.toLowerCase()}!`);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to complete transaction");
    } finally {
      setSaving(false);
    }
  }

  const cfg = TYPE_CONFIG[type];
  const Icon = cfg.icon;

  return (
    <div className="container py-4 pb-8 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => (step === "details" ? setStep("pick") : navigate(-1 as any))}
          className="w-8 h-8 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            {step === "pick" ? "Sell or Trade" : step === "details" ? `${cfg.label} Card` : "Done!"}
          </h1>
          <p className="text-xs text-gray-500">
            {step === "pick"
              ? "Select a card from your collection"
              : step === "details"
              ? `Fill in the ${type} details`
              : "Transaction recorded"}
          </p>
        </div>
      </div>

      {/* ---- STEP 1: Pick card ---- */}
      {step === "pick" && (
        <div className="space-y-4">
          {/* Type selector */}
          <div className="grid grid-cols-2 gap-3">
            {(["sell", "trade"] as OutboundType[]).map((t) => {
              const c = TYPE_CONFIG[t];
              const TIcon = c.icon;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    "flex items-center justify-center gap-2 py-3 rounded-xl border font-medium text-sm transition-all shadow-sm",
                    type === t
                      ? cn(c.activeBg, c.color, "shadow-md")
                      : "bg-white border-gray-100 text-gray-500 hover:border-gray-200"
                  )}
                >
                  <TIcon className="w-4 h-4" />
                  {c.label}
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your collection..."
              className="pl-9 bg-white border-gray-100 focus:border-green-600"
            />
          </div>

          {/* Card list */}
          {cardsLoading ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
            </div>
          ) : allCards.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm text-gray-400">No cards in your collection yet.</p>
              <Button variant="link" size="sm" className="text-green-700" onClick={() => navigate("/cards/new")}>Add your first card</Button>
            </div>
          ) : (
            <div className="space-y-2">
              {allCards.map((card) => (
                <CardRow
                  key={card.id}
                  card={card}
                  selected={selectedCardId === card.id}
                  onSelect={() => setSelectedCardId(card.id)}
                />
              ))}
            </div>
          )}

          <Button
            className="w-full h-11 font-semibold bg-green-700 hover:bg-green-800 text-white"
            disabled={!selectedCardId}
            onClick={() => setStep("details")}
          >
            Continue with {selectedCard?.name ?? "selected card"}
          </Button>
        </div>
      )}

      {/* ---- STEP 2: Transaction details ---- */}
      {step === "details" && selectedCard && (
        <div className="space-y-4">
          {/* Selected card preview */}
          <div className={cn("rounded-xl border p-3 flex items-center gap-3 shadow-sm", cfg.activeBg)}>
            <div className="w-10 h-14 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 flex items-center justify-center">
              {selectedCard.imageUrl ? (
                <img src={selectedCard.imageUrl} alt={selectedCard.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xl">🃏</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{selectedCard.name}</p>
              <p className="text-xs text-gray-500">{selectedCard.player ?? selectedCard.category}</p>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <Icon className={cn("w-4 h-4", cfg.color)} />
              <span className={cn("text-xs font-bold", cfg.color)}>{cfg.label}</span>
            </div>
          </div>

          {/* Details form */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-gray-600">
                  {type === "sell" ? "Sale Price ($)" : "Estimated Value ($)"}
                </Label>
                <Input
                  type="number" step="0.01" min="0"
                  value={form.price}
                  onChange={(e) => setF("price", e.target.value)}
                  placeholder={selectedCard.currentValue ? String(selectedCard.currentValue) : "0.00"}
                  className="bg-white border-gray-100 focus:border-green-600"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-gray-600">Date</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setF("date", e.target.value)}
                  className="bg-white border-gray-100 focus:border-green-600"
                />
              </div>
            </div>

            {type === "sell" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Platform</Label>
                  <Select value={form.platform} onValueChange={(v) => setF("platform", v)}>
                    <SelectTrigger className="bg-white border-gray-100">
                      <SelectValue placeholder="Select platform..." />
                    </SelectTrigger>
                    <SelectContent>
                      {PLATFORMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">Buyer (optional)</Label>
                  <Input
                    value={form.counterparty}
                    onChange={(e) => setF("counterparty", e.target.value)}
                    placeholder="e.g. @buyer123"
                    className="bg-white border-gray-100 focus:border-green-600"
                  />
                </div>
              </>
            )}

            {type === "trade" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-600">What did you receive in return?</Label>
                  <Input
                    value={form.tradedFor}
                    onChange={(e) => setF("tradedFor", e.target.value)}
                    placeholder="e.g. 2021 Prizm LeBron Silver"
                    className="bg-white border-gray-100 focus:border-green-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-gray-600">Trade Partner</Label>
                    <Input
                      value={form.counterparty}
                      onChange={(e) => setF("counterparty", e.target.value)}
                      placeholder="e.g. @collector99"
                      className="bg-white border-gray-100 focus:border-green-600"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-gray-600">Platform</Label>
                    <Select value={form.platform} onValueChange={(v) => setF("platform", v)}>
                      <SelectTrigger className="bg-white border-gray-100">
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        {PLATFORMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs text-gray-600">Notes (optional)</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setF("notes", e.target.value)}
                placeholder="Any additional details..."
                className="bg-white border-gray-100 focus:border-green-600 min-h-[60px]"
              />
            </div>
          </div>

          <Button
            className={cn("w-full h-12 font-semibold gap-2 text-white", type === "sell" ? "bg-green-600 hover:bg-green-700" : "bg-blue-600 hover:bg-blue-700")}
            onClick={handleConfirm}
            disabled={saving}
          >
            {saving ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
            ) : (
              <><Icon className="w-4 h-4" /> Confirm {cfg.label}</>
            )}
          </Button>
        </div>
      )}

      {/* ---- STEP 3: Done ---- */}
      {step === "done" && selectedCard && (
        <div className="space-y-4 text-center">
          <div className={cn("rounded-xl border p-8 flex flex-col items-center gap-4 shadow-sm", cfg.activeBg)}>
            <div className="w-16 h-16 rounded-full flex items-center justify-center bg-white shadow-sm">
              <Icon className={cn("w-8 h-8", cfg.color)} />
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">{cfg.verb}!</p>
              <p className="text-sm text-gray-500 mt-1">
                <span className="font-medium text-gray-900">{selectedCard.name}</span> has been marked as {cfg.verb.toLowerCase()} and the transaction has been logged.
              </p>
              {form.price && (
                <p className={cn("text-xl font-bold mt-3", cfg.color)}>
                  {type === "sell" ? "+" : ""}{formatCurrency(form.price)}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="h-11 border-gray-100 text-gray-700"
              onClick={() => {
                setStep("pick");
                setSelectedCardId(null);
                setForm({
                  price: "",
                  platform: "",
                  counterparty: "",
                  tradedFor: "",
                  notes: "",
                  date: new Date().toISOString().split("T")[0],
                });
              }}
            >
              {type === "sell" ? "Sell Another" : "Trade Another"}
            </Button>
            <Button className="h-11 bg-green-700 hover:bg-green-800 text-white" onClick={() => navigate("/transactions")}>
              View Transactions
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
