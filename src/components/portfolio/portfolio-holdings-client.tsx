"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpDown, Search } from "lucide-react";
import { AllocationChart } from "@/components/portfolio/allocation-chart";
import { FavoriteButton } from "@/components/portfolio/favorite-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ASSET_TYPE_META,
  formatCurrency,
  formatPercent,
  formatQuantity,
  formatSignedTHB,
  formatTHB,
  getPriceSourceLabel,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  AssetTypeValue,
  PortfolioDetailDTO,
  PortfolioSummaryDTO,
} from "@/types/portfolio";

interface PortfolioHoldingsClientProps {
  initialPortfolio: PortfolioDetailDTO;
  portfolios: PortfolioSummaryDTO[];
}

type SortField = "value" | "pnl" | "returnPct" | "weight" | "symbol";

export function PortfolioHoldingsClient({
  initialPortfolio,
  portfolios,
}: PortfolioHoldingsClientProps) {
  const [portfolio, setPortfolio] = React.useState(initialPortfolio);
  const [selectedId, setSelectedId] = React.useState(initialPortfolio.id);
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<AssetTypeValue | "ALL">(
    "ALL"
  );
  const [sortBy, setSortBy] = React.useState<SortField>("value");
  const [sortDesc, setSortDesc] = React.useState(true);

  const handleSelectPortfolio = async (id: string) => {
    setSelectedId(id);
    const res = await fetch(`/api/portfolios/${encodeURIComponent(id)}?range=ALL`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (res.ok && json.success) {
      setPortfolio(json.data);
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDesc((d) => !d);
    } else {
      setSortBy(field);
      setSortDesc(true);
    }
  };

  const filteredHoldings = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return portfolio.holdings
      .filter((h) => {
        if (typeFilter !== "ALL" && h.assetType !== typeFilter) return false;
        if (
          q &&
          !h.symbol.toLowerCase().includes(q) &&
          !h.name.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortBy === "value") diff = a.marketValueTHB - b.marketValueTHB;
        if (sortBy === "pnl") diff = a.unrealizedPnlTHB - b.unrealizedPnlTHB;
        if (sortBy === "returnPct")
          diff = a.unrealizedReturnPct - b.unrealizedReturnPct;
        if (sortBy === "weight") diff = a.weightPct - b.weightPct;
        if (sortBy === "symbol") diff = a.symbol.localeCompare(b.symbol);
        return sortDesc ? -diff : diff;
      });
  }, [portfolio.holdings, search, typeFilter, sortBy, sortDesc]);

  return (
    <div className="space-y-6">
      {/* Portfolio selector & KPI summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <select
            value={selectedId}
            onChange={(e) => handleSelectPortfolio(e.target.value)}
            className="h-9 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-foreground shadow-xs"
          >
            {portfolios.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
            {portfolio.type === "SIMULATED" ? "SIMULATED" : "DEMO DATA"}
          </span>
        </div>
        <Button asChild size="sm" className="bg-violet-600 text-white hover:bg-violet-700">
          <Link href="/simulated">Trade in Simulator</Link>
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <p className="text-xs font-medium text-muted-foreground">Total Value</p>
          <p className="mt-1.5 text-xl font-bold tabular-nums text-foreground">
            {formatTHB(portfolio.totalValueTHB)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Cash: {formatTHB(portfolio.cashBalanceTHB)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <p className="text-xs font-medium text-muted-foreground">Invested Capital</p>
          <p className="mt-1.5 text-xl font-bold tabular-nums text-foreground">
            {formatTHB(portfolio.investedCapitalTHB)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {portfolio.holdingsCount} active positions
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <p className="text-xs font-medium text-muted-foreground">Unrealized P&amp;L</p>
          <p
            className={cn(
              "mt-1.5 text-xl font-bold tabular-nums",
              portfolio.unrealizedPnlTHB >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            )}
          >
            {formatSignedTHB(portfolio.unrealizedPnlTHB)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Total Return: {formatPercent(portfolio.totalReturnPct, true)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <p className="text-xs font-medium text-muted-foreground">Realized P&amp;L</p>
          <p
            className={cn(
              "mt-1.5 text-xl font-bold tabular-nums",
              portfolio.realizedPnlTHB >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            )}
          >
            {formatSignedTHB(portfolio.realizedPnlTHB)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Closed trades &amp; dividends
          </p>
        </div>
      </div>

      <AllocationChart slices={portfolio.allocationByType} title="Portfolio Allocation Breakdown" />

      {/* Full Holdings Table */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              All Holdings ({filteredHoldings.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Click any asset to view full price chart, average purchase price, and transaction history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter symbol or name..."
                className="h-9 w-48 pl-8 text-xs"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as AssetTypeValue | "ALL")
              }
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
            >
              <option value="ALL">All Types</option>
              {Object.entries(ASSET_TYPE_META).map(([k, m]) => (
                <option key={k} value={k}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="pb-2.5 pr-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("symbol")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Asset <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2 pb-2.5 text-right">Qty</th>
                <th className="px-2 pb-2.5 text-right">Avg Buy Price</th>
                <th className="px-2 pb-2.5 text-right">Current Price</th>
                <th className="px-2 pb-2.5 text-right">Invested (THB)</th>
                <th className="px-2 pb-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("value")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Market Value <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2 pb-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("pnl")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Unrealized P&amp;L <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2 pb-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("weight")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Weight <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="pl-2 pb-2.5 text-right">Fav</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredHoldings.map((h) => {
                const pos = h.unrealizedPnlTHB >= 0;
                const src = getPriceSourceLabel(h.priceSource);
                return (
                  <tr
                    key={h.id}
                    className="transition-colors hover:bg-surface-muted/40"
                  >
                    <td className="py-3 pr-3">
                      <Link
                        href={`/markets/${encodeURIComponent(h.symbol)}`}
                        className="group block"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400">
                            {h.symbol}
                          </span>
                          <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {ASSET_TYPE_META[h.assetType]?.shortLabel}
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
                        <p className="mt-0.5 max-w-[200px] truncate text-[11px] text-muted-foreground">
                          {h.name}
                        </p>
                      </Link>
                    </td>
                    <td className="px-2 py-3 text-right font-medium tabular-nums">
                      {formatQuantity(h.quantity)}
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">
                      {formatCurrency(h.averageCostNative, h.currency)}
                    </td>
                    <td className="px-2 py-3 text-right font-semibold tabular-nums text-foreground">
                      {formatCurrency(h.currentPriceNative, h.currency)}
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums text-muted-foreground">
                      {formatTHB(h.totalCostBasisTHB)}
                    </td>
                    <td className="px-2 py-3 text-right font-semibold tabular-nums text-foreground">
                      {formatTHB(h.marketValueTHB)}
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums">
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
                    <td className="px-2 py-3 text-right font-medium tabular-nums text-muted-foreground">
                      {formatPercent(h.weightPct)}
                    </td>
                    <td className="pl-2 py-3 text-right">
                      <FavoriteButton
                        assetId={h.assetId}
                        symbol={h.symbol}
                        initialFavorite={h.isFavorite}
                      />
                    </td>
                  </tr>
                );
              })}
              {filteredHoldings.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No holdings match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
