import { useAuth } from "@/_core/hooks/useAuth";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  BookHeart,
  CreditCard,
  Grid3X3,
  LogOut,
  Plus,
  Upload,
  User,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

const NAV_ITEMS = [
  { href: "/", icon: BarChart3, label: "Dashboard" },
  { href: "/collection", icon: Grid3X3, label: "Collection" },
  { href: "/wishlist", icon: BookHeart, label: "Wishlist" },
  { href: "/transactions", icon: CreditCard, label: "Trades" },
];

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#fafafa] flex flex-col">
      {/* Top header */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-100">
        <div className="container flex items-center justify-between h-13 max-w-2xl mx-auto" style={{ height: "52px" }}>
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-green-700 flex items-center justify-center shadow-sm flex-shrink-0">
              <span className="text-white font-black text-base leading-none" style={{ fontFamily: "system-ui", letterSpacing: "-0.05em" }}>$</span>
            </div>
            <span className="font-semibold text-[15px] text-gray-900 tracking-tight">Cortinho.com</span>
          </Link>

          <div className="flex items-center gap-2">
            {/* Add card */}
            <Link href="/cards/new">
              <Button
                size="sm"
                className="h-8 gap-1.5 text-xs font-semibold rounded-full px-3.5 bg-green-700 hover:bg-green-800 text-white shadow-sm border-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </Button>
            </Link>

            {/* User menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors">
                  <User className="w-3.5 h-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-white border-gray-100 shadow-lg rounded-xl">
                <div className="px-3 py-2.5">
                  <p className="text-sm font-semibold truncate text-gray-900">{user?.name ?? "User"}</p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{user?.email ?? ""}</p>
                </div>
                <DropdownMenuSeparator className="bg-gray-100" />
                <DropdownMenuItem asChild>
                  <Link href="/account" className="gap-2 cursor-pointer text-gray-600 text-sm">
                    <User className="w-3.5 h-3.5" />
                    Account
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/import" className="gap-2 cursor-pointer text-gray-600 text-sm">
                    <Upload className="w-3.5 h-3.5" />
                    Import CSV
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-gray-100" />
                <DropdownMenuItem
                  className="text-red-500 focus:text-red-500 gap-2 text-sm"
                  onClick={() => logout()}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 pb-24 max-w-2xl mx-auto w-full">
        {children}
      </main>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100">
        <div className="flex items-center justify-around px-2 max-w-2xl mx-auto" style={{ height: "60px" }}>
          {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
            const isActive = href === "/" ? location === "/" : location.startsWith(href);
            return (
              <Link key={href} href={href} className="flex-1">
                <div className="flex flex-col items-center gap-1 py-1">
                  <div
                    className={cn(
                      "w-10 h-6 flex items-center justify-center rounded-full transition-all duration-150",
                      isActive ? "bg-green-50" : ""
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-[18px] h-[18px] transition-colors duration-150",
                        isActive ? "text-green-700" : "text-gray-400"
                      )}
                      strokeWidth={isActive ? 2.2 : 1.8}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[10px] leading-none transition-colors duration-150",
                      isActive ? "text-green-700 font-semibold" : "text-gray-400 font-medium"
                    )}
                  >
                    {label}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
        <div className="h-[env(safe-area-inset-bottom,0px)]" />
      </nav>
    </div>
  );
}
