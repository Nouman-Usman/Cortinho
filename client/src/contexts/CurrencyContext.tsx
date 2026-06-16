import { createContext, useContext, ReactNode } from "react";
import { trpc } from "@/lib/trpc";

export type SupportedCurrency = "USD" | "EUR" | "GBP" | "DKK";

export const CURRENCIES: { value: SupportedCurrency; label: string; symbol: string }[] = [
  { value: "USD", label: "US Dollar", symbol: "$" },
  { value: "EUR", label: "Euro", symbol: "€" },
  { value: "GBP", label: "British Pound", symbol: "£" },
  { value: "DKK", label: "Danish Krone", symbol: "kr" },
];

interface CurrencyContextValue {
  currency: SupportedCurrency;
  symbol: string;
  format: (val: string | number | null | undefined, opts?: { decimals?: boolean }) => string;
  isLoading: boolean;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "USD",
  symbol: "$",
  format: (val) => {
    if (val == null || val === "") return "—";
    const num = typeof val === "string" ? parseFloat(val) : val;
    if (isNaN(num)) return "—";
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(num);
  },
  isLoading: false,
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { data, isLoading } = trpc.user.preferences.useQuery(undefined, {
    staleTime: 5 * 60 * 1000, // cache for 5 minutes
  });

  const currency: SupportedCurrency = (data?.currency as SupportedCurrency) ?? "USD";
  const currencyInfo = CURRENCIES.find((c) => c.value === currency) ?? CURRENCIES[0];

  // Locale mapping for Intl.NumberFormat
  const localeMap: Record<SupportedCurrency, string> = {
    USD: "en-US",
    EUR: "de-DE",
    GBP: "en-GB",
    DKK: "da-DK",
  };

  function format(val: string | number | null | undefined, opts?: { decimals?: boolean }): string {
    if (val == null || val === "") return "—";
    const num = typeof val === "string" ? parseFloat(val) : val;
    if (isNaN(num)) return "—";
    return new Intl.NumberFormat(localeMap[currency], {
      style: "currency",
      currency,
      maximumFractionDigits: opts?.decimals ? 2 : 0,
    }).format(num);
  }

  return (
    <CurrencyContext.Provider value={{ currency, symbol: currencyInfo.symbol, format, isLoading }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
