import { trpc } from "@/lib/trpc";
import { CARD_CATEGORIES } from "@shared/types";
import type { Card } from "../../../drizzle/schema";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { ImageOff, Star, Award, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

const CATEGORY_BADGE_CLASS: Record<string, string> = {
  pokemon: "bg-yellow-50 text-yellow-700 border-yellow-200",
  soccer: "bg-green-50 text-green-700 border-green-200",
  basketball: "bg-green-50 text-green-700 border-green-200",
  football: "bg-blue-50 text-blue-700 border-blue-200",
  other: "bg-purple-50 text-purple-700 border-purple-200",
};

// priceTrend: positive = up, negative = down, 0 = flat, null = no data
function TrendBadge({ trend }: { trend: number | null | undefined }) {
  const { format } = useCurrency();
  if (trend == null) return null;
  if (trend > 0) {
    return (
      <span className="flex items-center gap-0.5 text-[9px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-1 py-0.5 rounded">
        <TrendingUp className="w-2.5 h-2.5" />
        +{format(trend)}
      </span>
    );
  }
  if (trend < 0) {
    return (
      <span className="flex items-center gap-0.5 text-[9px] font-bold text-red-500 bg-red-50 border border-red-200 px-1 py-0.5 rounded">
        <TrendingDown className="w-2.5 h-2.5" />
        {format(trend)}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-0.5 text-[9px] font-bold text-gray-400 bg-gray-50 border border-gray-100 px-1 py-0.5 rounded">
      <Minus className="w-2.5 h-2.5" />
      flat
    </span>
  );
}

type CardWithTrend = Card & { priceTrend?: number | null };

function CardItem({ card }: { card: CardWithTrend }) {
  const { format: formatCurrency } = useCurrency();
  const catInfo = CARD_CATEGORIES.find((c) => c.value === card.category);
  const value = formatCurrency(card.currentValue);

  return (
    <Link href={`/cards/${card.id}`}>
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden hover:border-gray-200 hover:shadow-sm transition-all active:scale-[0.98] cursor-pointer">
        {/* Card image */}
        <div className="relative aspect-[3/4] bg-gray-50 overflow-hidden">
          {card.imageUrl ? (
            <img
              src={card.imageUrl}
              alt={card.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-gray-200">
              <ImageOff className="w-5 h-5" />
            </div>
          )}

          {/* Badges overlay — top left */}
          <div className="absolute top-1.5 left-1.5 flex flex-col gap-1">
            {card.isGraded && (() => {
              const company = (card.gradeCompany ?? "").toUpperCase();
              const colorClass =
                company.startsWith("PSA") ? "bg-blue-600 text-white" :
                company.startsWith("BGS") || company.startsWith("BECKETT") ? "bg-red-600 text-white" :
                company.startsWith("CGC") ? "bg-orange-500 text-white" :
                company.startsWith("SGC") ? "bg-green-600 text-white" :
                "bg-gray-800 text-white";
              return (
                <div className={`${colorClass} text-[10px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1 shadow-sm`}>
                  <Award className="w-2.5 h-2.5" />
                  {card.gradeCompany
                    ? `${card.gradeCompany}${card.gradeValue ? ` ${card.gradeValue}` : ""}`
                    : card.gradeValue
                      ? `Graded ${card.gradeValue}`
                      : "Slab"}
                </div>
              );
            })()}
            {card.isRookie && (
              <div className="bg-yellow-400 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1">
                <Star className="w-2.5 h-2.5" />
                RC
              </div>
            )}
            {card.isAutograph && (
              <div className="bg-purple-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                AUTO
              </div>
            )}
            {card.parallel && (
              <div className="bg-orange-400 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md truncate max-w-[72px]">
                {card.parallel}
              </div>
            )}
          </div>

          {/* Value badge — bottom right */}
          {value && (
            <div className="absolute bottom-1.5 right-1.5 bg-black/75 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
              {value}
            </div>
          )}
        </div>

        {/* Card info */}
        <div className="p-2.5 space-y-1">
          <p className="text-xs font-semibold text-gray-900 leading-tight line-clamp-2">
            {card.name}
          </p>
          {card.player && (
            <p className="text-[10px] text-gray-500 truncate">{card.player}</p>
          )}
          <div className="flex items-center justify-between gap-1 flex-wrap">
            <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded border", CATEGORY_BADGE_CLASS[card.category] ?? "bg-gray-50 text-gray-600 border-gray-200")}>
              {catInfo?.emoji} {catInfo?.label}
            </span>
            {/* Trend sparkline arrow — only show if price history exists */}
            <TrendBadge trend={card.priceTrend} />
          </div>
        </div>
      </div>
    </Link>
  );
}

interface CardGridProps {
  cards: CardWithTrend[];
  isLoading: boolean;
  onRefetch?: () => void;
}

export default function CardGrid({ cards, isLoading, onRefetch }: CardGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="aspect-[3/4] rounded-xl bg-gray-100" />
            <Skeleton className="h-3 w-3/4 rounded bg-gray-100" />
            <Skeleton className="h-3 w-1/2 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center mb-4">
          <ImageOff className="w-5 h-5 text-gray-300" />
        </div>
        <p className="text-sm font-medium text-gray-900">No cards found</p>
        <p className="text-xs text-gray-500 mt-1">Try adjusting your filters or add a new card</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {cards.map((card) => (
        <CardItem key={card.id} card={card} />
      ))}
    </div>
  );
}
