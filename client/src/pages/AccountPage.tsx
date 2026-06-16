import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useCurrency, CURRENCIES, type SupportedCurrency } from "@/contexts/CurrencyContext";
import { toast } from "sonner";
import { ChevronLeft, Check } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

export default function AccountPage() {
  const { user } = useAuth();
  const { currency } = useCurrency();
  const utils = trpc.useUtils();

  const setCurrencyMutation = trpc.user.setCurrency.useMutation({
    onSuccess: (data) => {
      toast.success(`Currency set to ${data.currency}`);
      // Invalidate preferences so CurrencyContext re-fetches
      utils.user.preferences.invalidate();
    },
    onError: () => toast.error("Failed to update currency"),
  });

  function handleCurrencySelect(c: SupportedCurrency) {
    if (c === currency) return;
    setCurrencyMutation.mutate({ currency: c });
  }

  return (
    <div className="container py-4 space-y-6 max-w-md">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/">
          <button className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Account</h1>
          <p className="text-xs text-gray-500">Manage your preferences</p>
        </div>
      </div>

      {/* User info */}
      <section className="bg-white border border-gray-100 rounded-xl p-4 space-y-1">
        <h2 className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-3">Profile</h2>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
            <span className="text-green-800 font-bold text-sm">
              {user?.name?.charAt(0)?.toUpperCase() ?? "U"}
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">{user?.name ?? "User"}</p>
            <p className="text-xs text-gray-400">{user?.email ?? ""}</p>
          </div>
        </div>
      </section>

      {/* Currency selector */}
      <section className="bg-white border border-gray-100 rounded-xl p-4">
        <h2 className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-3">Currency</h2>
        <p className="text-xs text-gray-500 mb-4">
          All card values, prices, and totals will be displayed in your selected currency.
        </p>
        <div className="space-y-2">
          {CURRENCIES.map((c) => {
            const isSelected = c.value === currency;
            const isPending = setCurrencyMutation.isPending && setCurrencyMutation.variables?.currency === c.value;
            return (
              <button
                key={c.value}
                onClick={() => handleCurrencySelect(c.value)}
                disabled={setCurrencyMutation.isPending}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all",
                  isSelected
                    ? "border-green-600 bg-green-50"
                    : "border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold",
                    isSelected ? "bg-green-700 text-white" : "bg-gray-100 text-gray-600"
                  )}>
                    {c.symbol}
                  </span>
                  <div>
                    <p className={cn("text-sm font-semibold", isSelected ? "text-green-700" : "text-gray-900")}>
                      {c.value}
                    </p>
                    <p className="text-[11px] text-gray-400">{c.label}</p>
                  </div>
                </div>
                {isSelected && !isPending && (
                  <Check className="w-4 h-4 text-green-700" />
                )}
                {isPending && (
                  <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
