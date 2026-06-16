import { useEffect, useRef, useState } from "react";
import { Award, Star, TrendingUp } from "lucide-react";

// Fake card data to display in the animation
const DEMO_CARDS = [
  { name: "Charizard", set: "Base Set", number: "4/102", value: "$420", badge: "PSA 10", badgeColor: "bg-blue-600", isRookie: false },
  { name: "Lionel Messi", set: "2004 Topps", number: "RC", value: "$185", badge: null, badgeColor: "", isRookie: true },
  { name: "LeBron James", set: "2003 Topps Chrome", number: "111", value: "$340", badge: "BGS 9.5", badgeColor: "bg-red-600", isRookie: true },
  { name: "Pikachu", set: "Jungle", number: "60/64", value: "$28", badge: null, badgeColor: "", isRookie: false },
  { name: "Patrick Mahomes", set: "2017 Panini", number: "RC", value: "$210", badge: "PSA 9", badgeColor: "bg-blue-600", isRookie: true },
  { name: "Blastoise", set: "Base Set", number: "2/102", value: "$195", badge: "CGC 9", badgeColor: "bg-orange-500", isRookie: false },
  { name: "Erling Haaland", set: "2019 Topps", number: "RC", value: "$95", badge: null, badgeColor: "", isRookie: true },
  { name: "Mewtwo", set: "Base Set", number: "10/102", value: "$88", badge: "PSA 8", badgeColor: "bg-blue-600", isRookie: false },
];

const CARD_COLORS = [
  "from-yellow-100 to-yellow-50",
  "from-green-100 to-green-50",
  "from-blue-100 to-blue-50",
  "from-purple-100 to-purple-50",
  "from-orange-100 to-orange-50",
  "from-rose-100 to-rose-50",
];

function MiniCardTile({
  card,
  delay,
  col,
  row,
}: {
  card: typeof DEMO_CARDS[0];
  delay: number;
  col: number;
  row: number;
}) {
  const colorClass = CARD_COLORS[(col + row) % CARD_COLORS.length];
  return (
    <div
      className="absolute w-[90px] rounded-xl overflow-hidden shadow-md border border-white/60 bg-white"
      style={{
        left: `${col * 110 + (row % 2 === 0 ? 0 : 55)}px`,
        top: `${row * 130}px`,
        animation: `floatCard 8s ease-in-out infinite`,
        animationDelay: `${delay}s`,
        opacity: 0,
      }}
    >
      {/* Card image placeholder */}
      <div className={`h-[68px] bg-gradient-to-br ${colorClass} flex items-center justify-center relative`}>
        <span className="text-2xl select-none">
          {card.name.includes("Charizard") || card.name.includes("Pikachu") || card.name.includes("Blastoise") || card.name.includes("Mewtwo") ? "🃏" :
           card.name.includes("Messi") || card.name.includes("Haaland") ? "⚽" :
           card.name.includes("LeBron") ? "🏀" : "🏈"}
        </span>
        {/* Grade badge */}
        {card.badge && (
          <div className={`absolute top-1 left-1 ${card.badgeColor} text-white text-[8px] font-bold px-1 py-0.5 rounded flex items-center gap-0.5`}>
            <Award className="w-2 h-2" />
            {card.badge}
          </div>
        )}
        {/* RC badge */}
        {card.isRookie && (
          <div className="absolute top-1 right-1 bg-yellow-400 text-black text-[8px] font-bold px-1 py-0.5 rounded flex items-center gap-0.5">
            <Star className="w-2 h-2" />
            RC
          </div>
        )}
        {/* Value */}
        <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[8px] font-bold px-1 py-0.5 rounded">
          {card.value}
        </div>
      </div>
      {/* Info */}
      <div className="p-1.5">
        <p className="text-[9px] font-bold text-gray-800 truncate leading-tight">{card.name}</p>
        <p className="text-[8px] text-gray-400 truncate">{card.set}</p>
      </div>
    </div>
  );
}

function ScanAnimation() {
  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{ animation: "scanPulse 4s ease-in-out infinite" }}
    >
      {/* Scan frame corners */}
      <div className="absolute inset-8 rounded-2xl border-2 border-green-500/40">
        <div className="absolute -top-px -left-px w-6 h-6 border-t-2 border-l-2 border-green-500 rounded-tl-xl" />
        <div className="absolute -top-px -right-px w-6 h-6 border-t-2 border-r-2 border-green-500 rounded-tr-xl" />
        <div className="absolute -bottom-px -left-px w-6 h-6 border-b-2 border-l-2 border-green-500 rounded-bl-xl" />
        <div className="absolute -bottom-px -right-px w-6 h-6 border-b-2 border-r-2 border-green-500 rounded-br-xl" />
        {/* Scan line */}
        <div
          className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-green-400 to-transparent"
          style={{ animation: "scanLine 2s ease-in-out infinite" }}
        />
      </div>
    </div>
  );
}

function ValueCounter({ target, prefix = "$", duration = 2000 }: { target: number; prefix?: string; duration?: number }) {
  const [value, setValue] = useState(0);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const animate = (timestamp: number) => {
      if (!startRef.current) startRef.current = timestamp;
      const elapsed = timestamp - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return (
    <span>
      {prefix}{value.toLocaleString()}
    </span>
  );
}

export default function HeroAnimation() {
  const [phase, setPhase] = useState<"scan" | "result" | "grid">("scan");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true);
    const cycle = () => {
      setPhase("scan");
      setTimeout(() => setPhase("result"), 2500);
      setTimeout(() => setPhase("grid"), 5000);
      setTimeout(cycle, 9000);
    };
    const t = setTimeout(cycle, 300);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{
        opacity: visible ? 1 : 0,
        transition: "opacity 0.8s ease",
      }}
    >
      {/* ── Phase 1: Scan ── */}
      <div
        className="absolute inset-0 flex items-center justify-center transition-all duration-700"
        style={{
          opacity: phase === "scan" ? 1 : 0,
          transform: phase === "scan" ? "scale(1)" : "scale(0.95)",
        }}
      >
        <div className="relative w-48 h-64 rounded-2xl overflow-hidden shadow-2xl bg-gradient-to-br from-yellow-100 to-yellow-50 border border-white/80">
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-7xl select-none">🃏</span>
          </div>
          <ScanAnimation />
        </div>
        {/* Scanning label */}
        <div
          className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-2"
          style={{ animation: "pulse 1.5s ease-in-out infinite" }}
        >
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          Scanning card...
        </div>
      </div>

      {/* ── Phase 2: Result ── */}
      <div
        className="absolute inset-0 flex items-center justify-center transition-all duration-700"
        style={{
          opacity: phase === "result" ? 1 : 0,
          transform: phase === "result" ? "scale(1)" : "scale(1.05)",
        }}
      >
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-5 w-64">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
              <span className="text-green-700 text-base">✓</span>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900">Card identified</p>
              <p className="text-[10px] text-green-600">Verified via Pokémon TCG database</p>
            </div>
          </div>
          <div className="space-y-2">
            {[
              { label: "Name", value: "Charizard" },
              { label: "Set", value: "Base Set" },
              { label: "Card #", value: "4/102" },
              { label: "Rarity", value: "Holo Rare" },
            ].map((row) => (
              <div key={row.label} className="flex justify-between items-center">
                <span className="text-[10px] text-gray-400">{row.label}</span>
                <span className="text-[10px] font-semibold text-gray-800">{row.value}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-gray-50 flex items-center justify-between">
            <span className="text-[10px] text-gray-400">Pricecharting</span>
            <span className="text-sm font-black text-green-700">$420</span>
          </div>
        </div>
      </div>

      {/* ── Phase 3: Collection grid ── */}
      <div
        className="absolute inset-0 flex items-center justify-center transition-all duration-700"
        style={{
          opacity: phase === "grid" ? 1 : 0,
          transform: phase === "grid" ? "scale(1)" : "scale(0.95)",
        }}
      >
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 w-72">
          {/* Mini dashboard header */}
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs font-bold text-gray-900">My Collection</p>
              <p className="text-[10px] text-gray-400">8 cards</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-gray-400">Total Value</p>
              <p className="text-sm font-black text-green-700">
                {phase === "grid" ? <ValueCounter target={1361} /> : "$0"}
              </p>
            </div>
          </div>
          {/* Mini trend bar */}
          <div className="flex items-center gap-1.5 mb-3 bg-green-50 rounded-lg px-2 py-1.5">
            <TrendingUp className="w-3 h-3 text-green-600" />
            <span className="text-[10px] text-green-700 font-semibold">+$42 this week</span>
          </div>
          {/* Mini card grid */}
          <div className="grid grid-cols-4 gap-1.5">
            {DEMO_CARDS.slice(0, 8).map((card, i) => (
              <div
                key={card.name}
                className={`aspect-[3/4] rounded-lg bg-gradient-to-br ${CARD_COLORS[i % CARD_COLORS.length]} border border-white/60 flex items-center justify-center text-lg shadow-sm`}
                style={{
                  animation: phase === "grid" ? `popIn 0.4s ease forwards` : "none",
                  animationDelay: `${i * 0.06}s`,
                  opacity: 0,
                }}
              >
                {card.name.includes("Charizard") || card.name.includes("Pikachu") || card.name.includes("Blastoise") || card.name.includes("Mewtwo") ? "🃏" :
                 card.name.includes("Messi") || card.name.includes("Haaland") ? "⚽" :
                 card.name.includes("LeBron") ? "🏀" : "🏈"}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CSS keyframes injected via style tag */}
      <style>{`
        @keyframes floatCard {
          0% { opacity: 0; transform: translateY(20px); }
          10% { opacity: 1; }
          80% { opacity: 1; }
          100% { opacity: 0; transform: translateY(-20px); }
        }
        @keyframes scanLine {
          0% { top: 0%; }
          50% { top: 100%; }
          100% { top: 0%; }
        }
        @keyframes scanPulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        @keyframes popIn {
          0% { opacity: 0; transform: scale(0.7); }
          70% { transform: scale(1.1); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  );
}
