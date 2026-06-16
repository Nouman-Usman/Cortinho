import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { CurrencyProvider } from "./contexts/CurrencyContext";
import CollectionPage from "./pages/CollectionPage";
import DashboardPage from "./pages/DashboardPage";
import WishlistPage from "./pages/WishlistPage";
import TransactionsPage from "./pages/TransactionsPage";
import CardDetailPage from "./pages/CardDetailPage";
import CardFormPage from './pages/CardFormPage';
import ImportPage from './pages/ImportPage';
import SellTradePage from './pages/SellTradePage';
import AccountPage from './pages/AccountPage';
import SealedFormPage from './pages/SealedFormPage';
import SealedDetailPage from './pages/SealedDetailPage';
import LoginPage from "./pages/LoginPage";
import LandingPage from "./pages/LandingPage";
import AuthCompletePage from "./pages/AuthCompletePage";
import AppLayout from "./components/AppLayout";
import { useAuth } from "./_core/hooks/useAuth";

function AuthenticatedRoutes() {
  return (
    <CurrencyProvider>
    <AppLayout>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/collection" component={CollectionPage} />
        <Route path="/wishlist" component={WishlistPage} />
        <Route path="/transactions" component={TransactionsPage} />
        <Route path="/cards/new" component={CardFormPage} />
        <Route path="/cards/:id/edit" component={CardFormPage} />
        <Route path="/cards/:id" component={CardDetailPage} />
        <Route path="/import" component={ImportPage} />
        <Route path="/sell-trade" component={SellTradePage} />
        <Route path="/account" component={AccountPage} />
        <Route path="/sealed/new" component={SealedFormPage} />
        <Route path="/sealed/:id/edit" component={SealedFormPage} />
        <Route path="/sealed/:id" component={SealedDetailPage} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
    </CurrencyProvider>
  );
}

function Router() {
  const { user, loading } = useAuth();

  // The /auth/complete page must be accessible before auth is resolved
  // so Safari can set the cookie via a same-origin request.
  if (window.location.pathname === "/auth/complete") {
    return <AuthCompletePage />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400 text-sm">Loading Cortinho.com...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return <AuthenticatedRoutes />;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster position="top-center" richColors />
            <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
