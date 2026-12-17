"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  BookmarkCheck,
  Calculator,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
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
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Overview",
    href: "/",
    icon: LayoutDashboard,
    matchExact: true,
  },
  {
    label: "DCA Calculator",
    href: "/calculator",
    icon: Calculator,
  },
  {
    label: "Saved Plans",
    href: "/plans",
    icon: BookmarkCheck,
  },
  {
    label: "About DCA",
    href: "/about",
    icon: BookOpen,
  },
];

function getPageMeta(pathname: string): { title: string; description: string } {
  if (pathname === "/") {
    return {
      title: "Overview",
      description:
        "Monitor your saved investment plans and explore Dollar-Cost Averaging.",
    };
  }
  if (pathname.startsWith("/calculator")) {
    return {
      title: "DCA Calculator",
      description:
        "Model monthly contributions, compound growth projections, and save plans.",
    };
  }
  if (pathname === "/plans") {
    return {
      title: "Saved Plans",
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
    title: "DCA Planner & Saver",
    description: "Kasetsart Investment Club — Recruitment 2027",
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
    <nav aria-label="Main navigation" className="flex flex-col gap-1 px-3 py-4">
      <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Workspace
      </p>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-[#0B1F3A] text-white shadow-xs dark:bg-[#2563EB]"
                : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                active
                  ? "text-[#10B981] dark:text-white"
                  : "text-muted-foreground group-hover:text-foreground"
              )}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Link href="/" className="focus:outline-none">
            <KicLogo />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

        <div className="border-t border-border p-4">
          <div className="rounded-lg border border-border bg-surface-muted/60 p-3.5">
            <p className="text-xs font-semibold text-foreground">
              KIC Recruitment 2027
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Projections use monthly compounding and are for educational
              planning only.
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
            className="fixed inset-0 bg-[#0B1F3A]/50 backdrop-blur-[1px]"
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
            <div className="border-t border-border p-4">
              <p className="text-xs text-muted-foreground">
                DCA Planner &amp; Saver — Kasetsart Investment Club
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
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
            {!pathname.startsWith("/calculator") && (
              <Button asChild size="sm" variant="secondary" className="hidden sm:inline-flex">
                <Link href="/calculator">
                  <Plus className="h-4 w-4" />
                  New Calculation
                </Link>
              </Button>
            )}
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

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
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
