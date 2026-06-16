import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ArrowLeft, Edit, Package, TrendingUp, Plus, X } from "lucide-react";
import { useCurrency } from "@/contexts/CurrencyContext";
import { CARD_CATEGORIES } from "@shared/types";

export default function SealedDetailPage() {
  const { id } = useParams<{ id: string }>();
  const productId = parseInt(id, 10);
  const [, navigate] = useLocation();
  const { format: fmt } = useCurrency();

  const utils = trpc.useUtils();
  const { data: product, isLoading } = trpc.sealed.get.useQuery({ id: productId });
  const { data: history } = trpc.sealed.priceHistory.list.useQuery({ sealedProductId: productId });

  const [showLogForm, setShowLogForm] = useState(false);
  const [logValue, setLogValue] = useState("");
  const [logNote, setLogNote] = useState("");

  const logPrice = trpc.sealed.priceHistory.add.useMutation({
    onSuccess: () => {
      toast.success("Price logged");
      setShowLogForm(false);
      setLogValue("");
      setLogNote("");
      utils.sealed.get.invalidate({ id: productId });
      utils.sealed.priceHistory.list.invalidate({ sealedProductId: productId });
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-green-700 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container py-8 text-center">
        <p className="text-gray-500">Product not found.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/collection")}>Back to Collection</Button>
      </div>
    );
  }

  const catMeta = CARD_CATEGORIES.find((c) => c.value === product.category);
  const pl = Number(product.currentValue ?? 0) - Number(product.purchasePrice ?? 0);

  return (
    <div className="container py-4 max-w-lg mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button onClick={() => navigate("/collection")} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">
          <ArrowLeft className="w-4 h-4 text-gray-600" />
        </button>
        <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => navigate(`/sealed/${productId}/edit`)}>
          <Edit className="w-3.5 h-3.5" /> Edit
        </Button>
      </div>

      {/* Product image */}
      <div className="w-full aspect-[4/3] rounded-2xl bg-gray-50 overflow-hidden flex items-center justify-center">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-contain" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-gray-300">
            <Package className="w-16 h-16" />
            <span className="text-sm">No photo</span>
          </div>
        )}
      </div>

      {/* Product info */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-medium">
              📦 Sealed
            </span>
            {product.productType && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{product.productType}</span>
            )}
          </div>
          <h1 className="text-xl font-bold text-gray-900">{product.name}</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {catMeta?.emoji} {catMeta?.label}
            {product.setName && ` · ${product.setName}`}
            {product.year && ` · ${product.year}`}
            {product.language && ` · ${product.language}`}
          </p>
        </div>

        {product.quantity > 1 && (
          <div className="text-sm text-gray-600">Quantity: <span className="font-semibold">{product.quantity}</span></div>
        )}

        {/* Value stats */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="text-center">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Value</p>
            <p className="text-base font-bold text-gray-900">{fmt(Number(product.currentValue ?? 0))}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Cost</p>
            <p className="text-base font-bold text-gray-900">{fmt(Number(product.purchasePrice ?? 0))}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">P&amp;L</p>
            <p className={`text-base font-bold ${pl >= 0 ? "text-emerald-600" : "text-red-500"}`}>
              {pl >= 0 ? "+" : ""}{fmt(pl)}
            </p>
          </div>
        </div>

        {product.notes && (
          <p className="text-sm text-gray-500 border-t border-gray-50 pt-3">{product.notes}</p>
        )}
      </div>

      {/* Price history */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-green-700" />
            <h2 className="text-sm font-semibold text-gray-900">Price History</h2>
          </div>
          <button
            onClick={() => setShowLogForm((v) => !v)}
            className="flex items-center gap-1 text-xs font-medium text-green-700 hover:text-green-800"
          >
            {showLogForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showLogForm ? "Cancel" : "Log Price"}
          </button>
        </div>

        {showLogForm && (
          <div className="mb-4 p-3 bg-green-50 rounded-xl space-y-2">
            <div className="flex gap-2">
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="Value"
                value={logValue}
                onChange={(e) => setLogValue(e.target.value)}
                className="flex-1"
              />
              <Button
                size="sm"
                className="bg-green-700 hover:bg-green-800 text-white"
                onClick={() => {
                  if (!logValue) { toast.error("Enter a value"); return; }
                  logPrice.mutate({ sealedProductId: productId, value: parseFloat(logValue), notes: logNote || undefined });
                }}
                disabled={logPrice.isPending}
              >
                {logPrice.isPending ? "..." : "Log"}
              </Button>
            </div>
            <Input
              placeholder="Source / note (optional)"
              value={logNote}
              onChange={(e) => setLogNote(e.target.value)}
            />
          </div>
        )}

        {history && history.length > 0 ? (
          <div className="space-y-2">
            {history.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-semibold text-gray-900">{fmt(Number(entry.value))}</p>
                  {entry.notes && <p className="text-xs text-gray-400">{entry.notes}</p>}
                </div>
                <p className="text-xs text-gray-400">
                  {new Date(entry.recordedAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400 text-center py-4">No price history yet. Log your first price above.</p>
        )}
      </div>
    </div>
  );
}
