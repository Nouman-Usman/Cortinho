import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import HeroAnimation from "@/components/HeroAnimation";
import { useEffect, useState } from "react";
import {
  Camera,
  TrendingUp,
  BarChart3,
  Award,
  Star,
  ArrowRight,
  Layers,
  RefreshCw,
  Search,
} from "lucide-react";

const FEATURES = [
  {
    icon: Camera,
    title: "AI-Powered Scan",
    desc: "Point your camera at any card. Our AI instantly identifies the name, set, year, and card number — verified against the full Pokémon TCG database.",
    color: "bg-orange-50 text-orange-600",
  },
  {
    icon: TrendingUp,
    title: "Live Price Tracking",
    desc: "Look up Pricecharting values for any card and log prices with a source note. Watch your portfolio value grow over time on the Dashboard chart.",
    color: "bg-green-50 text-green-700",
  },
  {
    icon: Award,
    title: "Graded Slab Support",
    desc: "Track PSA, BGS, CGC, and SGC slabs with grade company and score. Filter your collection to show only slabs and see their combined value instantly.",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: BarChart3,
    title: "Collection Insights",
    desc: "See your total value split by category and raw vs. graded. The Dashboard shows portfolio value over time so you always know where you stand.",
    color: "bg-purple-50 text-purple-600",
  },
  {
    icon: Star,
    title: "Rookie & Auto Filters",
    desc: "Tag rookie cards and autographs, then filter your entire collection to surface only the special cards. Badges appear right on the grid tiles.",
    color: "bg-yellow-50 text-yellow-600",
  },
  {
    icon: Layers,
    title: "Set Completion Tracker",
    desc: "See exactly how many cards you have from each Pokémon set — progress bars, set symbols, and series info all in one place.",
    color: "bg-rose-50 text-rose-600",
  },
  {
    icon: RefreshCw,
    title: "Trade & Sell Tracking",
    desc: "Log trades and sales with acquisition cost and sale price. Track your P&L across your entire collection history.",
    color: "bg-teal-50 text-teal-600",
  },
  {
    icon: Search,
    title: "Duplicate Detection",
    desc: "Adding a card you already own? The app warns you before you save so you never accidentally double-up your collection.",
    color: "bg-gray-50 text-gray-600",
  },
];

const SPORTS = [
  { emoji: "🃏", label: "Pokémon" },
  { emoji: "⚽", label: "Soccer" },
  { emoji: "🏀", label: "Basketball" },
  { emoji: "🏈", label: "Football" },
];

const LAUNCH_DATE = new Date("2026-08-01T00:00:00");

function useCountdown(target: Date) {
  const calc = () => {
    const diff = Math.max(0, target.getTime() - Date.now());
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    };
  };
  const [time, setTime] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setTime(calc()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export default function LandingPage() {
  const handleSignIn = () => {
    window.location.href = getLoginUrl();
  };
  const { days, hours, minutes, seconds } = useCountdown(LAUNCH_DATE);

  return (
    <div className="min-h-screen bg-white text-gray-900 overflow-x-hidden">

      {/* ── Announcement banner ── */}
      <div className="bg-green-700 text-white text-center py-2.5 px-4">
        <p className="text-xs sm:text-sm font-semibold">
          🎉 <span className="font-black">Free for founding friends</span> — public launch on <span className="font-black">August 1st</span>.
          {" "}
          <button onClick={handleSignIn} className="underline underline-offset-2 hover:no-underline font-bold">
            Join now →
          </button>
        </p>
      </div>

      {/* ── Nav ── */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-green-700 flex items-center justify-center shadow-sm">
              <span className="text-white font-black text-lg leading-none" style={{ letterSpacing: "-0.05em" }}>$</span>
            </div>
            <span className="font-bold text-gray-900 text-base tracking-tight">Cortinho.com</span>
          </div>
          <Button
            size="sm"
            onClick={handleSignIn}
            className="h-8 px-4 text-xs font-semibold bg-green-700 hover:bg-green-800 text-white rounded-lg"
          >
            Sign in
          </Button>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-white">
        {/* Background gradient blobs */}
        <div className="absolute -top-32 -right-32 w-[480px] h-[480px] rounded-full bg-green-50 opacity-60 blur-3xl pointer-events-none" />
        <div className="absolute top-40 -left-24 w-[320px] h-[320px] rounded-full bg-orange-50 opacity-50 blur-3xl pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-5 pt-16 pb-20">
          <div className="flex flex-col lg:flex-row items-center gap-12">

            {/* ── Left: copy ── */}
            <div className="flex-1 text-center lg:text-left">
              {/* Pill badge */}
              <div className="inline-flex items-center gap-1.5 bg-orange-50 border border-orange-200 text-orange-700 text-xs font-semibold px-3 py-1 rounded-full mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                Early access · Free for founding friends
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-gray-900 leading-[1.05] mb-5">
                Your card collection,<br />
                <span className="text-green-700">perfectly organised.</span>
              </h1>

              <p className="text-base sm:text-lg text-gray-500 max-w-xl lg:max-w-none mb-8 leading-relaxed">
                Scan, track, and value your trading card collection in seconds. Pokémon, Soccer, Basketball, Football — all in one place.
              </p>

              {/* Sport pills */}
              <div className="flex items-center justify-center lg:justify-start gap-2 flex-wrap mb-10">
                {SPORTS.map((s) => (
                  <span
                    key={s.label}
                    className="flex items-center gap-1.5 bg-white border border-gray-100 text-gray-600 text-xs font-medium px-3 py-1.5 rounded-full shadow-sm"
                  >
                    <span>{s.emoji}</span> {s.label}
                  </span>
                ))}
              </div>

              {/* CTA buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 mb-8">
                <Button
                  size="lg"
                  onClick={handleSignIn}
                  className="h-12 px-8 text-base font-semibold bg-green-700 hover:bg-green-800 text-white rounded-xl shadow-md shadow-green-100 gap-2"
                >
                  Join for free
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={handleSignIn}
                  className="h-12 px-8 text-base font-semibold border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50 rounded-xl"
                >
                  Sign in
                </Button>
              </div>

              {/* Countdown to launch */}
              <div className="flex flex-col items-center lg:items-start gap-2">
                <p className="text-xs text-gray-400 font-medium uppercase tracking-widest">Public launch in</p>
                <div className="flex items-center gap-3">
                  {[
                    { value: days, label: "Days" },
                    { value: hours, label: "Hrs" },
                    { value: minutes, label: "Min" },
                    { value: seconds, label: "Sec" },
                  ].map(({ value, label }, i) => (
                    <div key={label} className="flex items-center gap-3">
                      <div className="text-center">
                        <div className="w-14 h-14 bg-gray-900 text-white rounded-xl flex items-center justify-center font-black text-xl tabular-nums">
                          {String(value).padStart(2, "0")}
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1 font-medium">{label}</p>
                      </div>
                      {i < 3 && <span className="text-gray-300 font-black text-xl mb-4">:</span>}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-400">August 1st, 2026 · Founding friends get free access forever</p>
              </div>
            </div>

            {/* ── Right: animated app preview ── */}
            <div className="flex-shrink-0 w-full lg:w-[380px] h-[420px] relative">
              {/* Phone frame */}
              <div className="relative mx-auto w-[280px] h-[420px] rounded-[2.5rem] border-[8px] border-gray-900 bg-gray-900 shadow-2xl overflow-hidden">
                {/* Status bar */}
                <div className="absolute top-0 left-0 right-0 h-7 bg-gray-900 z-10 flex items-center justify-center">
                  <div className="w-16 h-4 bg-gray-800 rounded-full" />
                </div>
                {/* Screen */}
                <div className="absolute inset-0 top-7 bg-gray-50 overflow-hidden">
                  <HeroAnimation />
                </div>
              </div>
              {/* Floating badge: PSA 10 */}
              <div className="absolute top-8 -right-4 bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 animate-bounce" style={{ animationDuration: "3s" }}>
                <span>🏆</span> PSA 10
              </div>
              {/* Floating badge: value */}
              <div className="absolute bottom-16 -left-4 bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5" style={{ animation: "floatBadge 4s ease-in-out infinite" }}>
                <span>📈</span> +$42 this week
              </div>
            </div>

          </div>
        </div>

        <style>{`
          @keyframes floatBadge {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-6px); }
          }
        `}</style>
      </section>

      {/* ── Stats strip ── */}
      <section className="bg-gray-50 border-y border-gray-100 py-8">
        <div className="max-w-5xl mx-auto px-5 grid grid-cols-3 gap-4 text-center">
          {[
            { value: "20,000+", label: "Pokémon cards in database" },
            { value: "171", label: "Sets supported" },
            { value: "AI", label: "Instant card recognition" },
          ].map((s) => (
            <div key={s.label}>
              <p className="text-2xl sm:text-3xl font-black text-green-700">{s.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section className="max-w-5xl mx-auto px-5 py-20">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight mb-3">
            Everything a collector needs
          </h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            Built for serious collectors who want more than a spreadsheet.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white border border-gray-100 rounded-2xl p-5 hover:border-gray-200 hover:shadow-sm transition-all"
              >
                <div className={`w-9 h-9 rounded-xl ${f.color} flex items-center justify-center mb-3`}>
                  <Icon className="w-4.5 h-4.5" strokeWidth={2} />
                </div>
                <h3 className="text-sm font-bold text-gray-900 mb-1.5">{f.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="bg-gray-50 border-y border-gray-100 py-20">
        <div className="max-w-5xl mx-auto px-5">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight mb-3">
              Up and running in 30 seconds
            </h2>
            <p className="text-sm text-gray-500">No setup. No spreadsheets. Just scan and go.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              {
                step: "1",
                title: "Sign in",
                desc: "Create your free account with a single click. No credit card needed.",
                color: "bg-green-700",
              },
              {
                step: "2",
                title: "Scan a card",
                desc: "Take a photo of any trading card. AI fills in the name, set, year, and card number automatically.",
                color: "bg-orange-500",
              },
              {
                step: "3",
                title: "Track your value",
                desc: "Look up Pricecharting prices, log them, and watch your portfolio chart grow over time.",
                color: "bg-blue-600",
              },
            ].map((s) => (
              <div key={s.step} className="flex gap-4">
                <div className={`w-9 h-9 rounded-xl ${s.color} text-white font-black text-base flex items-center justify-center flex-shrink-0 mt-0.5`}>
                  {s.step}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 mb-1">{s.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="max-w-5xl mx-auto px-5 py-20 text-center">
        <div className="bg-green-700 rounded-3xl px-8 py-14 relative overflow-hidden">
          {/* Decorative blobs */}
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-green-600 opacity-40 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 w-36 h-36 rounded-full bg-green-800 opacity-40 blur-2xl pointer-events-none" />

          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mx-auto mb-5">
              <span className="text-white font-black text-2xl leading-none" style={{ letterSpacing: "-0.05em" }}>$</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-3">
              Start building your vault today
            </h2>
            <p className="text-green-100 text-sm max-w-sm mx-auto mb-8 leading-relaxed">
              Join collectors who use Cortinho.com to track, value, and grow their card collections.
            </p>
            <Button
              size="lg"
              onClick={handleSignIn}
              className="h-12 px-8 text-base font-semibold bg-white text-green-700 hover:bg-green-50 rounded-xl shadow-lg gap-2"
            >
              Get started free
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-5xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-green-700 flex items-center justify-center">
              <span className="text-white font-black text-xs leading-none" style={{ letterSpacing: "-0.05em" }}>$</span>
            </div>
            <span className="text-sm font-semibold text-gray-700">Cortinho.com</span>
          </div>
          <p className="text-xs text-gray-400">Your personal trading card collection manager.</p>
          <p className="text-xs text-gray-400">Cortinho.com er en del af <span className="font-semibold text-gray-500">Donkey Power Holding</span></p>
          <button
            onClick={handleSignIn}
            className="text-xs text-green-700 font-semibold hover:underline"
          >
            Sign in →
          </button>
        </div>
      </footer>
    </div>
  );
}
