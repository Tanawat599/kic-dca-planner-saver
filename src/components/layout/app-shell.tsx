"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BookOpen,
  BookmarkCheck,
  Briefcase,
  Calculator,
  Compass,
  FlaskConical,
  Home,
  Menu,
  Moon,
  Plus,
  Star,
  Sun,
  X,
} from "lucide-react";
import { Toaster } from "sonner";
import { KicLogo } from "@/components/layout/kic-logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
  badge?: string;
}

interface NavSection {
  title?: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    items: [
      { label: "Overview", href: "/", icon: Home, matchExact: true },
      { label: "Portfolio", href: "/portfolio", icon: Briefcase },
      { label: "Market Explorer", href: "/markets", icon: Compass },
      { label: "Watchlist", href: "/watchlist", icon: Star },
    ],
  },
  {
    title: "TOOLS",
    items: [
      {
        label: "Simulated Portfolio",
        href: "/simulated",
        icon: FlaskConical,
        badge: "Paper",
      },
      { label: "DCA Planner", href: "/calculator", icon: Calculator },
      { label: "Saved DCA Plans", href: "/plans", icon: BookmarkCheck },
    ],
  },
  {
    title: "MANAGE",
    items: [
      { label: "Transactions", href: "/transactions", icon: ArrowLeftRight },
      { label: "About DCA", href: "/about", icon: BookOpen },
    ],
  },
];

function getPageMeta(pathname: string): { title: string; description: string } {
  if (pathname === "/") {
    return {
      title: "Overview",
      description:
        "Portfolio valuation, P&L performance, asset allocation, and holdings.",
    };
  }
  if (pathname.startsWith("/portfolio")) {
    return {
      title: "Portfolio & Holdings",
      description:
        "Detailed position breakdown, average cost basis, and asset allocation.",
    };
  }
  if (pathname === "/markets") {
    return {
      title: "Market Explorer",
      description:
        "Thai & US stocks, ETFs, mutual funds, gold, forex, and crypto.",
    };
  }
  if (pathname.startsWith("/markets/")) {
    return {
      title: "Asset Detail",
      description:
        "Historical price chart, your holdings, average cost, and trade history.",
    };
  }
  if (pathname.startsWith("/watchlist")) {
    return {
      title: "Watchlist & Favorites",
      description:
        "Track favorite assets, daily price moves, and quick portfolio exposure.",
    };
  }
  if (pathname.startsWith("/simulated")) {
    return {
      title: "Simulated Portfolio",
      description:
        "Paper trading sandbox with virtual cash, BUY/SELL execution, and P&L tracking.",
    };
  }
  if (pathname.startsWith("/transactions")) {
    return {
      title: "Transactions",
      description:
        "Complete ledger of buys, sells, deposits, withdrawals, dividends, and fees.",
    };
  }
  if (pathname.startsWith("/calculator")) {
    return {
      title: "DCA Planner",
      description:
        "Model monthly contributions, compound growth projections, and save plans.",
    };
  }
  if (pathname === "/plans") {
    return {
      title: "Saved DCA Plans",
      description:
        "Review, search, inspect, and manage your saved DCA investment plans.",
    };
  }
  if (pathname.startsWith("/plans/")) {
    return {
      title: "Plan Details",
      description:
        "Full investment parameters, compound growth chart, and yearly breakdown.",
    };
  }
  if (pathname.startsWith("/about")) {
    return {
      title: "About DCA",
      description:
        "Learn how Dollar-Cost Averaging and long-term compounding work.",
    };
  }
  return {
    title: "KIC Portfolio",
    description: "Kasetsart Investment Club — Portfolio & DCA Platform",
  };
}

function subscribeTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("kic-theme-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("kic-theme-change", callback);
  };
}

function getClientThemeSnapshot(): boolean {
  return window.localStorage.getItem("kic-dca-theme") === "dark";
}

function getServerThemeSnapshot(): boolean {
  return false;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const isDark = React.useSyncExternalStore(
    subscribeTheme,
    getClientThemeSnapshot,
    getServerThemeSnapshot
  );

  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    window.localStorage.setItem("kic-dca-theme", nextDark ? "dark" : "light");
    window.dispatchEvent(new Event("kic-theme-change"));
  };

  const pageMeta = getPageMeta(pathname);

  const isActive = (item: NavItem) => {
    if (item.matchExact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Main navigation" className="flex flex-col gap-5 px-3 py-4">
      {NAV_SECTIONS.map((section, idx) => (
        <div key={section.title ?? idx} className="space-y-1">
          {section.title && (
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              {section.title}
            </p>
          )}
          {section.items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex items-center justify-between rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors",
                  active
                    ? "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                )}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-violet-600 dark:text-violet-400"
                        : "text-muted-foreground/80 group-hover:text-foreground"
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                      active
                        ? "bg-violet-200/70 text-violet-800 dark:bg-violet-500/30 dark:text-violet-200"
                        : "bg-surface-muted text-muted-foreground"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link href="/" className="focus:outline-none">
            <KicLogo />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

        <div className="border-t border-border p-3.5">
          <div className="rounded-xl border border-border bg-surface-muted/60 p-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <p className="text-xs font-semibold text-foreground">
                KIC Demo Workspace
              </p>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Demo portfolios &amp; paper trading run on PostgreSQL. Live quotes
              are clearly marked.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-5">
              <Link href="/" onClick={() => setMobileMenuOpen(false)}>
                <KicLogo />
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(() => setMobileMenuOpen(false))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
                {pageMeta.title}
              </h1>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                {pageMeta.description}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              asChild
              size="sm"
              className="hidden bg-violet-600 text-white hover:bg-violet-700 sm:inline-flex"
            >
              <Link href="/simulated">
                <Plus className="h-4 w-4" />
                Simulate Trade
              </Link>
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>

      <Toaster
        position="bottom-right"
        richColors
        toastOptions={{
          classNames: {
            toast: "rounded-xl border border-border shadow-md",
          },
        }}
      />
    </div>
  );
}
