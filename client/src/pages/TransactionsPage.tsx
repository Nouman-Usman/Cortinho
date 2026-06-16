import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
  Trash2,
  Plus,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TYPE_CONFIG = {
  buy: {
    label: "Acquired",
    icon: TrendingDown,
    color: "text-red-500",
    bg: "bg-red-50 border-red-200",
    iconBg: "bg-red-100",
    sign: "-",
  },
  sell: {
    label: "Sold",
    icon: TrendingUp,
    color: "text-green-600",
    bg: "bg-green-50 border-green-200",
    iconBg: "bg-green-100",
    sign: "+",
  },
  trade: {
    label: "Traded",
    icon: ArrowLeftRight,
    color: "text-blue-600",
    bg: "bg-blue-50 border-blue-200",
    iconBg: "bg-blue-100",
    sign: "",
  },
};

function TransactionRow({ tx, onDelete }: { tx: any; onDelete: () => void }) {
  const cfg = TYPE_CONFIG[tx.type as keyof typeof TYPE_CONFIG];
  const Icon = cfg.icon;
  const { format: formatCurrency } = useCurrency();

  const isPulled = tx.notes?.startsWith("Pulled from:");
  const isGift = tx.notes === "Received as gift" || tx.notes?.includes("Received as gift");

  const displayLabel = isPulled ? "Pulled" : isGift ? "Gift" : cfg.label;

  return (
    <div className={cn("bg-white border rounded-xl p-4 flex items-start gap-3 shadow-sm", cfg.bg)}>
      <div className={cn("w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0", cfg.iconBg)}>
        <Icon className={cn("w-4 h-4", cfg.color)} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900">{displayLabel}</p>
            {tx.counterparty && (
              <p className="text-xs text-gray-500 truncate">
                {tx.type === "sell" ? "Buyer" : tx.type === "trade" ? "Partner" : "From"}: {tx.counterparty}
              </p>
            )}
            {tx.platform && (
              <p className="text-xs text-gray-500">via {tx.platform}</p>
            )}
          </div>
          <div className="text-right flex-shrink-0">
            {tx.price && Number(tx.price) > 0 && (
              <p className={cn("text-sm font-bold", cfg.color)}>
                {cfg.sign}{formatCurrency(tx.price)}
              </p>
            )}
            <p className="text-[10px] text-gray-400">
              {new Date(tx.transactionDate).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
        </div>

        {tx.notes && !isGift && (
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{tx.notes}</p>
        )}

        {tx.cardId && (
          <a
            href={`/cards/${tx.cardId}`}
            className="inline-flex items-center gap-1 text-[10px] text-green-700 hover:text-green-800 mt-1.5 transition-colors font-medium"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink className="w-3 h-3" />
            View card
          </a>
        )}
      </div>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button className="w-6 h-6 flex items-center justify-center text-gray-300 hover:text-red-500 transition-colors flex-shrink-0 mt-0.5">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-gray-900">Delete transaction?</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-500">
              This will remove the transaction record but will not change the card's status.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-gray-100">Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600 text-white" onClick={onDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function TransactionsPage() {
  const [, navigate] = useLocation();
  const [page, setPage] = useState(1);
  const { format: formatCurrency } = useCurrency();

  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.cards.transactions.list.useQuery({ page, limit: 20 });
  const deleteMutation = trpc.cards.transactions.delete.useMutation();

  async function handleDelete(id: number) {
    try {
      await deleteMutation.mutateAsync({ id });
      await utils.cards.transactions.list.invalidate();
      toast.success("Transaction deleted");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to delete");
    }
  }

  const txs = data?.transactions ?? [];

  const totalBought = txs.filter((t) => t.type === "buy").reduce((s, t) => s + Number(t.price ?? 0), 0);
  const totalSold = txs.filter((t) => t.type === "sell").reduce((s, t) => s + Number(t.price ?? 0), 0);
  const netPL = totalSold - totalBought;

  return (
    <div className="container py-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Transactions</h1>
          <p className="text-xs text-gray-500">{data?.total ?? 0} total</p>
        </div>
        <Button
          size="sm"
          className="h-8 gap-1.5 text-xs bg-green-600 hover:bg-green-700 text-white"
          onClick={() => navigate("/sell-trade")}
        >
          <Plus className="w-3.5 h-3.5" /> Sell / Trade
        </Button>
      </div>

      {/* Summary */}
      {txs.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center shadow-sm">
            <p className="text-[10px] text-gray-400 mb-1">Spent</p>
            <p className="text-sm font-bold text-red-600">
              {formatCurrency(totalBought)}
            </p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-center shadow-sm">
            <p className="text-[10px] text-gray-400 mb-1">Earned</p>
            <p className="text-sm font-bold text-green-600">
              {formatCurrency(totalSold)}
            </p>
          </div>
          <div className={cn(
            "border rounded-xl p-3 text-center shadow-sm",
            netPL >= 0 ? "bg-emerald-50 border-emerald-200" : "bg-red-50 border-red-200"
          )}>
            <p className="text-[10px] text-gray-400 mb-1">Net P&L</p>
            <p className={cn("text-sm font-bold", netPL >= 0 ? "text-emerald-600" : "text-red-600")}>
              {netPL >= 0 ? "+" : ""}{formatCurrency(netPL)}
            </p>
          </div>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : txs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <span className="text-5xl mb-4">💸</span>
          <p className="text-sm font-medium text-gray-900">No transactions yet</p>
          <p className="text-xs text-gray-500 mt-1">
            Transactions are created automatically when you acquire, sell, or trade cards.
          </p>
          <div className="flex gap-2 mt-4">
            <Button size="sm" variant="outline" className="h-8 text-xs border-gray-100 text-gray-700" onClick={() => navigate("/cards/new")}>
              Acquire Card
            </Button>
            <Button size="sm" className="h-8 text-xs bg-green-600 hover:bg-green-700 text-white" onClick={() => navigate("/sell-trade")}>
              Sell / Trade
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {txs.map((tx) => (
            <TransactionRow key={tx.id} tx={tx} onDelete={() => handleDelete(tx.id)} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.total > 20 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="h-8 text-xs border-gray-100 text-gray-700">
            Previous
          </Button>
          <span className="text-xs text-gray-400">{page} / {Math.ceil(data.total / 20)}</span>
          <Button variant="outline" size="sm" disabled={txs.length < 20} onClick={() => setPage((p) => p + 1)} className="h-8 text-xs border-gray-100 text-gray-700">
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
