"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  FlaskConical,
  RefreshCw,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { AllocationChart } from "@/components/portfolio/allocation-chart";
import { FavoriteButton } from "@/components/portfolio/favorite-button";
import { PnlPerformanceChart } from "@/components/portfolio/pnl-performance-chart";
import { Button } from "@/components/ui/button";
import {
  ASSET_TYPE_META,
  formatCurrency,
  formatDateTime,
  formatPercent,
  formatQuantity,
  formatSignedTHB,
  formatTHB,
  getPriceSourceLabel,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  FavoriteDTO,
  PortfolioDetailDTO,
  PortfolioSummaryDTO,
  TimeframeValue,
} from "@/types/portfolio";

interface DashboardClientProps {
  initialPortfolio: PortfolioDetailDTO;
  portfolios: PortfolioSummaryDTO[];
  initialFavorites: FavoriteDTO[];
  savedPlansCount: number;
  savedPlansTotalProjected: number;
}

export function DashboardClient({
  initialPortfolio,
  portfolios,
  initialFavorites,
  savedPlansCount,
  savedPlansTotalProjected,
}: DashboardClientProps) {
  const [portfolio, setPortfolio] =
    React.useState<PortfolioDetailDTO>(initialPortfolio);
  const [selectedId, setSelectedId] = React.useState(initialPortfolio.id);
  const [timeframe, setTimeframe] = React.useState<TimeframeValue>("ALL");
  const [loadingChart, setLoadingChart] = React.useState(false);
  const [refreshingPrices, setRefreshingPrices] = React.useState(false);

  const loadPortfolio = React.useCallback(
    async (id: string, range: TimeframeValue) => {
      setLoadingChart(true);
      try {
        const res = await fetch(
          `/api/portfolios/${encodeURIComponent(id)}?range=${range}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (res.ok && json.success) {
          setPortfolio(json.data);
        }
      } catch {
        toast.error("Failed to refresh portfolio data.");
      } finally {
        setLoadingChart(false);
      }
    },
    []
  );

  const handlePortfolioSwitch = (nextId: string) => {
    setSelectedId(nextId);
    loadPortfolio(nextId, timeframe);
  };

  const handleTimeframeChange = (nextTf: TimeframeValue) => {
    setTimeframe(nextTf);
    loadPortfolio(selectedId, nextTf);
  };

  const handleRefreshPrices = async () => {
    setRefreshingPrices(true);
    try {
      const res = await fetch("/api/markets/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: true }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const { updatedLive, demoUnchanged } = json.data;
        toast.success(
          `Prices synced: ${updatedLive} live API quotes updated (${demoUnchanged} demo/local unchanged).`
        );
        await loadPortfolio(selectedId, timeframe);
      } else {
        toast.error("Live market refresh failed.");
      }
    } catch {
      toast.error("Network error while refreshing prices.");
    } finally {
      setRefreshingPrices(false);
    }
  };

  const isDailyPos = portfolio.dailyPnlTHB >= 0;
  const isTotalPos = portfolio.totalProfitLossTHB >= 0;
  const isSimulated = portfolio.type === "SIMULATED";

  return (
    <div className="space-y-6">
      {/* Portseido-style Demo / Simulated Notice Banner */}
      <div className="flex flex-col gap-3 rounded-xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-amber-950 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
        <div className="flex items-center gap-2.5 text-sm">
          <FlaskConical className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
          <p>
            <span className="font-semibold">
              {isSimulated
                ? "SIMULATED / PAPER TRADING PORTFOLIO."
                : "DEMO DATA PORTFOLIO."}
            </span>{" "}
            <span className="text-amber-900/85 dark:text-amber-200/85">
              {isSimulated
                ? "Virtual cash and simulated trades for risk-free strategy testing."
                : "Pre-seeded multi-asset sample data. Create your own simulated portfolio anytime."}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            asChild
            size="sm"
            className="bg-violet-600 text-white hover:bg-violet-700"
          >
            <Link href="/simulated">Paper Trading</Link>
          </Button>
        </div>
      </div>

      {/* Portfolio Switcher & Refresh Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="portfolio-select" className="sr-only">
            Select portfolio
          </label>
          <select
            id="portfolio-select"
            value={selectedId}
            onChange={(e) => handlePortfolioSwitch(e.target.value)}
            className="h-9 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-foreground shadow-xs focus:border-violet-500 focus:outline-none"
          >
            {portfolios.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
              isSimulated
                ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
            )}
          >
            {isSimulated ? "SIMULATED" : "DEMO DATA"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            USD/THB:{" "}
            <span className="font-semibold tabular-nums text-foreground">
              ฿{portfolio.usdThbRate.toFixed(2)}
            </span>
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshPrices}
            disabled={refreshingPrices}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", refreshingPrices && "animate-spin")}
            />
            {refreshingPrices ? "Syncing..." : "Refresh Live Prices"}
          </Button>
        </div>
      </div>

      {/* Portseido-inspired Hero Valuation + Key Stats Card */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          {/* Left: Hero Valuation */}
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-muted-foreground">
              {portfolio.name}
            </p>
            <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums text-foreground sm:text-4xl">
              {formatTHB(portfolio.totalValueTHB)}
            </p>

            <div className="mt-3 space-y-1 text-xs font-medium tabular-nums">
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-semibold",
                    isDailyPos
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  )}
                >
                  {isDailyPos ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  {formatSignedTHB(portfolio.dailyPnlTHB)} (
                  {formatPercent(portfolio.dailyPnlPct, true)})
                </span>
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  TODAY
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "font-semibold",
                    isTotalPos
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  )}
                >
                  {formatSignedTHB(portfolio.totalProfitLossTHB)} (
                  {formatPercent(portfolio.totalReturnPct, true)})
                </span>
                <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                  ALL TIME
                </span>
              </div>
            </div>

            <p className="mt-3 text-[11px] text-muted-foreground">
              Last updated: {formatDateTime(portfolio.updatedAt)}
            </p>
          </div>

          {/* Right: 3-column Key Stats Breakdown */}
          <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Invested Capital
              </p>
              <p className="text-xl font-bold tabular-nums text-foreground">
                {formatTHB(portfolio.investedCapitalTHB)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Net deposits &amp; contributions
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Unrealized P&amp;L
              </p>
              <p
                className={cn(
                  "text-xl font-bold tabular-nums",
                  portfolio.unrealizedPnlTHB >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                )}
              >
                {formatSignedTHB(portfolio.unrealizedPnlTHB)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Across {portfolio.holdingsCount} active positions
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Cash &amp; Realized P&amp;L
              </p>
              <p className="text-xl font-bold tabular-nums text-foreground">
                {formatTHB(portfolio.cashBalanceTHB)}
              </p>
              <p className="text-[11px] tabular-nums text-muted-foreground">
                Realized:{" "}
                <span
                  className={cn(
                    "font-semibold",
                    portfolio.realizedPnlTHB >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  )}
                >
                  {formatSignedTHB(portfolio.realizedPnlTHB)}
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive P&L / Portfolio Value Chart (1W / 1M / 6M / 1Y / ALL) */}
      <PnlPerformanceChart
        snapshots={portfolio.snapshots}
        timeframe={timeframe}
        onTimeframeChange={handleTimeframeChange}
        periodPerformance={portfolio.periodPerformance}
        loading={loadingChart}
      />

      {/* Allocation & Top Holdings */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AllocationChart slices={portfolio.allocationByType} />
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Top Holdings
              </h3>
              <p className="text-xs text-muted-foreground">
                Average cost basis, market value, and unrealized P&amp;L
              </p>
            </div>
            <Link
              href="/portfolio"
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-400"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2.5 pr-3">Asset</th>
                  <th className="pb-2.5 px-2 text-right">Avg / Price</th>
                  <th className="pb-2.5 px-2 text-right">Value (THB)</th>
                  <th className="pb-2.5 px-2 text-right">P&amp;L</th>
                  <th className="pb-2.5 pl-2 text-right">Fav</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {portfolio.holdings.slice(0, 6).map((h) => {
                  const pos = h.unrealizedPnlTHB >= 0;
                  const meta = ASSET_TYPE_META[h.assetType];
                  return (
                    <tr
                      key={h.id}
                      className="transition-colors hover:bg-surface-muted/40"
                    >
                      <td className="py-2.5 pr-3">
                        <Link
                          href={`/markets/${encodeURIComponent(h.symbol)}`}
                          className="group block"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400">
                              {h.symbol}
                            </span>
                            <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                              {meta?.shortLabel ?? h.assetType}
                            </span>
                          </div>
                          <p className="mt-0.5 max-w-[160px] truncate text-[11px] text-muted-foreground">
                            {formatQuantity(h.quantity)} units ·{" "}
                            {formatPercent(h.weightPct)}
                          </p>
                        </Link>
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">
                        <p className="font-medium text-foreground">
                          {formatCurrency(h.currentPriceNative, h.currency)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Avg {formatCurrency(h.averageCostNative, h.currency)}
                        </p>
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">
                        <p className="font-semibold text-foreground">
                          {formatTHB(h.marketValueTHB)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Cost {formatTHB(h.totalCostBasisTHB)}
                        </p>
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums">
                        <p
                          className={cn(
                            "font-semibold",
                            pos
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-red-600 dark:text-red-400"
                          )}
                        >
                          {formatSignedTHB(h.unrealizedPnlTHB)}
                        </p>
                        <p
                          className={cn(
                            "text-[11px]",
                            pos
                              ? "text-emerald-600/80 dark:text-emerald-400/80"
                              : "text-red-600/80 dark:text-red-400/80"
                          )}
                        >
                          {formatPercent(h.unrealizedReturnPct, true)}
                        </p>
                      </td>
                      <td className="pl-2 py-2.5 text-right">
                        <FavoriteButton
                          assetId={h.assetId}
                          symbol={h.symbol}
                          initialFavorite={h.isFavorite}
                        />
                      </td>
                    </tr>
                  );
                })}
                {portfolio.holdings.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-sm text-muted-foreground"
                    >
                      No holdings yet.{" "}
                      <Link
                        href="/simulated"
                        className="font-semibold text-violet-600 hover:underline"
                      >
                        Execute your first simulated trade
                      </Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Row: Watchlist Preview & DCA Planner Quick Card */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Watchlist Preview */}
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
              <h3 className="text-sm font-semibold text-foreground">
                Watchlist Snapshot
              </h3>
            </div>
            <Link
              href="/watchlist"
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-400"
            >
              Manage Watchlist
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {initialFavorites.slice(0, 4).map((fav) => {
              const a = fav.asset;
              const pos = a.dailyChangePct >= 0;
              const src = getPriceSourceLabel(a.priceSource);
              return (
                <Link
                  key={fav.id}
                  href={`/markets/${encodeURIComponent(a.symbol)}`}
                  className="flex items-center justify-between rounded-xl border border-border p-3 transition-colors hover:border-violet-300 hover:bg-surface-muted/40 dark:hover:border-violet-500/40"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-foreground">
                        {a.symbol}
                      </span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[9px] font-semibold",
                          src.tone === "live"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-surface-muted text-muted-foreground"
                        )}
                      >
                        {src.label}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {a.name}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-xs font-bold text-foreground">
                      {formatCurrency(a.currentPrice, a.currency)}
                    </p>
                    <p
                      className={cn(
                        "text-[11px] font-semibold",
                        pos
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      )}
                    >
                      {formatPercent(a.dailyChangePct, true)}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* DCA Planner Summary Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-gradient-to-br from-violet-600 to-indigo-700 p-5 text-white shadow-xs lg:col-span-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
              <Calculator className="h-3.5 w-3.5" />
              DCA Planner &amp; Saver
            </div>
            <h3 className="mt-3 text-lg font-bold tracking-tight">
              Plan Your Long-Term Compounding
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-violet-100">
              You have{" "}
              <span className="font-semibold text-white">
                {savedPlansCount} saved DCA{" "}
                {savedPlansCount === 1 ? "plan" : "plans"}
              </span>{" "}
              projecting{" "}
              <span className="font-semibold text-white tabular-nums">
                {formatTHB(savedPlansTotalProjected)}
              </span>{" "}
              in combined future value.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              asChild
              size="sm"
              className="bg-white text-violet-700 hover:bg-violet-50"
            >
              <Link href="/calculator">Open DCA Calculator</Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20"
            >
              <Link href="/plans">Saved Plans</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
