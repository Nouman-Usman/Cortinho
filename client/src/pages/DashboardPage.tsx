import { trpc } from "@/lib/trpc";
import { CARD_CATEGORIES } from "@shared/types";
import { ArrowRight, Plus, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import CardGrid from "@/components/CardGrid";
import { useCurrency } from "@/contexts/CurrencyContext";

const CATEGORY_COLORS: Record<string, string> = {
  pokemon: "#F5C800",   // Brazilian gold
  soccer: "#006400",    // Deep green
  basketball: "#009DC4", // Sky blue
  football: "#228B22",  // Forest green
  other: "#a855f7",
};

function StatCard({
  title,
  value,
  href,
  sub,
  accent,
}: {
  title: string;
  value: string | number;
  href?: string;
  sub?: string;
  accent?: "green" | "yellow" | "pink" | "red" | "neutral";
}) {
  const valueColor = {
    green: "text-green-700",
    yellow: "text-yellow-600",
    pink: "text-pink-500",
    red: "text-red-500",
    neutral: "text-gray-900",
  }[accent ?? "neutral"];

  const inner = (
    <div className="bg-white border border-gray-100 rounded-xl p-4 hover:border-gray-200 transition-all relative group">
      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2">{title}</p>
      <p className={`text-[22px] font-bold leading-none ${valueColor}`}>{value}</p>
      {sub && <p className="text-[11px] text-gray-400 mt-1.5">{sub}</p>}
      {href && (
        <ArrowRight className="absolute top-4 right-4 w-3.5 h-3.5 text-gray-300 group-hover:text-gray-400 transition-colors" />
      )}
    </div>
  );

  return href ? <Link href={href}>{inner}</Link> : inner;
}

function formatChartDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function DashboardPage() {
  const { format: formatCurrency } = useCurrency();
  const { data: stats, isLoading: statsLoading } = trpc.cards.stats.useQuery();
  const { data: recentData, isLoading: recentLoading } = trpc.cards.list.useQuery({
    status: "collection",
    sortBy: "createdAt",
    sortDir: "desc",
    page: 1,
    limit: 6,
  });
  const { data: valueHistory, isLoading: historyLoading } = trpc.cards.portfolioValueHistory.useQuery({ days: 90 });

  const pieData = stats
    ? Object.entries(stats.byCategory)
        .filter(([, count]) => count > 0)
        .map(([key, count]) => ({
          name: CARD_CATEGORIES.find((c) => c.value === key)?.label ?? key,
          value: count,
          color: CATEGORY_COLORS[key] ?? "#888",
        }))
    : [];

  const plPositive = (stats?.profitLoss ?? 0) >= 0;
  const plZero = (stats?.profitLoss ?? 0) === 0;

  const hasValueHistory = (valueHistory?.length ?? 0) >= 2;

  // Determine if portfolio is trending up
  const firstVal = valueHistory?.[0]?.value ?? 0;
  const lastVal = valueHistory?.[valueHistory.length - 1]?.value ?? 0;
  const trending = lastVal >= firstVal;

  return (
    <div className="container py-5 space-y-5">
      {/* Header */}
      <div className="pt-1">
        <h1 className="text-[22px] font-bold text-gray-900">Overview</h1>
        <p className="text-sm text-gray-400 mt-0.5">Your collection at a glance</p>
      </div>

      {/* Stats grid */}
      {statsLoading ? (
        <div className="grid grid-cols-2 gap-2.5">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-[88px] rounded-xl bg-gray-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <StatCard
            title="Cards"
            value={stats?.totalCards ?? 0}
            href="/collection"
            sub={`${stats?.collectionCount ?? 0} in collection`}
            accent="neutral"
          />
          <StatCard
            title="Total Value"
            value={formatCurrency(stats?.totalValue ?? 0)}
            sub={`Cost: ${formatCurrency(stats?.totalCost ?? 0)}`}
            accent="green"
          />
          <StatCard
            title="Wishlist"
            value={stats?.wishlistCount ?? 0}
            href="/wishlist"
            sub="cards wanted"
            accent="neutral"
          />
          <StatCard
            title="P&L"
            value={`${plPositive && !plZero ? "+" : ""}${formatCurrency(stats?.profitLoss ?? 0)}`}
            sub={plZero ? "break even" : plPositive ? "profit" : "loss"}
            accent={plZero ? "neutral" : plPositive ? "green" : "red"}
          />
        </div>
      )}

      {/* Portfolio value over time chart */}
      {!historyLoading && hasValueHistory && (
        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Portfolio Value — Last 90 Days</p>
            <div className={`flex items-center gap-1 text-[11px] font-semibold ${trending ? "text-green-600" : "text-red-500"}`}>
              <TrendingUp className={`w-3 h-3 ${!trending ? "rotate-180" : ""}`} />
              {trending ? "Up" : "Down"}
            </div>
          </div>
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={valueHistory} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="valueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#15803d" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#15803d" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatChartDate}
                  tick={{ fontSize: 9, fill: "#9ca3af" }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 9, fill: "#9ca3af" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatCurrency(v)}
                />
                <Tooltip
                  contentStyle={{
                    background: "#fff",
                    border: "1px solid #f3f4f6",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#111",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                  }}
                  formatter={(v: number) => [formatCurrency(v), "Value"]}
                  labelFormatter={formatChartDate}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#15803d"
                  strokeWidth={2}
                  fill="url(#valueGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: "#15803d" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Category breakdown */}
      {!statsLoading && pieData.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-4">By Category</p>
          <div className="flex items-center gap-4">
            <div className="w-24 h-24 flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={22}
                    outerRadius={44}
                    paddingAngle={3}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "#fff",
                      border: "1px solid #f3f4f6",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#111",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2">
              {pieData.map((entry) => (
                <div key={entry.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: entry.color }} />
                    <span className="text-xs text-gray-500">{entry.name}</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-900">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recent cards */}
      {!recentLoading && (recentData?.cards?.length ?? 0) > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Recently Added</p>
            <Link href="/collection">
              <button className="text-xs text-green-700 font-medium flex items-center gap-1 hover:text-green-800">
                View all <ArrowRight className="w-3 h-3" />
              </button>
            </Link>
          </div>
          <CardGrid cards={recentData?.cards ?? []} isLoading={recentLoading} />
        </div>
      )}

      {/* Empty state */}
      {stats?.totalCards === 0 && !statsLoading && (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-green-50 flex items-center justify-center mb-4">
            <span className="text-green-700 font-black text-2xl" style={{ letterSpacing: "-0.05em" }}>$</span>
          </div>
          <p className="text-base font-semibold text-gray-900">Your vault is empty</p>
          <p className="text-sm text-gray-500 mt-1 mb-5">Start building your collection today</p>
          <Link href="/cards/new">
            <Button className="gap-2 bg-green-700 hover:bg-green-800 text-white shadow-sm">
              <Plus className="w-4 h-4" />
              Add First Card
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
