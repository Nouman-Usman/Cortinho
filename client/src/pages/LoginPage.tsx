import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6">
      {/* Logo / branding */}
      <div className="flex flex-col items-center gap-5 mb-10">
        <div className="w-16 h-16 rounded-2xl bg-green-700 flex items-center justify-center shadow-lg shadow-green-200">
          <span className="text-white font-black text-3xl leading-none" style={{ letterSpacing: "-0.05em" }}>$</span>
        </div>
        <div className="text-center">
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">Cortinho.com</h1>
          <p className="text-gray-400 mt-1 text-sm">Your personal card collection manager</p>
        </div>
      </div>

      {/* Feature highlights */}
      <div className="w-full max-w-xs space-y-3 mb-10">
        {[
          { icon: "⚡", label: "Pokémon, Soccer, Basketball & Football" },
          { icon: "📊", label: "Track value and collection stats" },
          { icon: "📸", label: "Photo uploads for every card" },
          { icon: "🔄", label: "Trade & sell tracking" },
        ].map((f) => (
          <div key={f.label} className="flex items-center gap-3 text-sm text-gray-500">
            <span className="text-base">{f.icon}</span>
            <span>{f.label}</span>
          </div>
        ))}
      </div>

      {/* CTA */}
      <Button
        size="lg"
        className="w-full max-w-xs h-12 text-base font-semibold bg-green-700 hover:bg-green-800 text-white rounded-xl shadow-md shadow-green-100"
        onClick={() => { window.location.href = getLoginUrl(); }}
      >
        Sign in to get started
      </Button>

      <p className="text-xs text-gray-400 mt-6 text-center max-w-xs">
        Sign in with your Manus account to access your collection from any device.
      </p>
    </div>
  );
}
