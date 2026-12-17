"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpDown, Briefcase, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { FavoriteButton } from "@/components/portfolio/favorite-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ASSET_TYPE_META,
  formatCurrency,
  formatDateTime,
  formatPercent,
  formatSignedCurrency,
  formatSignedTHB,
  formatTHB,
  getPriceSourceLabel,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AssetDTO, AssetTypeValue } from "@/types/portfolio";

interface MarketExplorerClientProps {
  initialAssets: AssetDTO[];
  usdThbRate: number;
}

const CATEGORY_TABS: Array<{ id: AssetTypeValue | "ALL"; label: string }> = [
  { id: "ALL", label: "All Assets" },
  { id: "TH_STOCK", label: "Thai Stocks" },
  { id: "US_STOCK", label: "US Stocks" },
  { id: "ETF", label: "ETFs" },
  { id: "MUTUAL_FUND", label: "Mutual Funds" },
  { id: "GOLD", label: "Gold" },
  { id: "FOREX", label: "Forex" },
  { id: "CRYPTO", label: "Crypto" },
];

type SortKey = "symbol" | "price" | "changePct" | "owned";

export function MarketExplorerClient({
  initialAssets,
  usdThbRate,
}: MarketExplorerClientProps) {
  const [assets, setAssets] = React.useState<AssetDTO[]>(initialAssets);
  const [category, setCategory] = React.useState<AssetTypeValue | "ALL">("ALL");
  const [search, setSearch] = React.useState("");
  const [onlyOwned, setOnlyOwned] = React.useState(false);
  const [sortKey, setSortKey] = React.useState<SortKey>("symbol");
  const [sortDesc, setSortDesc] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/markets/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: true }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error("Refresh failed");
      }

      const listRes = await fetch("/api/markets", { cache: "no-store" });
      const listJson = await listRes.json();
      if (listRes.ok && listJson.success) {
        setAssets(listJson.data.assets);
      }

      const { updatedLive, demoUnchanged } = json.data;
      toast.success(
        `Synced ${updatedLive} live market quotes (${demoUnchanged} demo/local unchanged).`
      );
    } catch {
      toast.error("Failed to fetch live prices. Demo/cached prices preserved.");
    } finally {
      setRefreshing(false);
    }
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDesc((d) => !d);
    } else {
      setSortKey(key);
      setSortDesc(key !== "symbol");
    }
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets
      .filter((a) => {
        if (category !== "ALL" && a.assetType !== category) return false;
        if (onlyOwned && !a.userHoldingSummary) return false;
        if (
          q &&
          !a.symbol.toLowerCase().includes(q) &&
          !a.name.toLowerCase().includes(q) &&
          !(a.sector ?? "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortKey === "symbol") diff = a.symbol.localeCompare(b.symbol);
        if (sortKey === "price") diff = a.currentPrice - b.currentPrice;
        if (sortKey === "changePct") diff = a.dailyChangePct - b.dailyChangePct;
        if (sortKey === "owned") {
          diff =
            (a.userHoldingSummary?.marketValueTHB ?? 0) -
            (b.userHoldingSummary?.marketValueTHB ?? 0);
        }
        return sortDesc ? -diff : diff;
      });
  }, [assets, category, search, onlyOwned, sortKey, sortDesc]);

  const liveCount = assets.filter((a) => a.priceSource === "LIVE_API").length;
  const ownedCount = assets.filter((a) => Boolean(a.userHoldingSummary)).length;

  return (
    <div className="space-y-5">
      {/* Top Info & Live Sync Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-foreground">
            {assets.length} Instruments
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Live API: <strong className="text-foreground">{liveCount}</strong>
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Briefcase className="h-3.5 w-3.5 text-violet-600" />
            Owned in Portfolios:{" "}
            <strong className="text-foreground">{ownedCount}</strong>
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">
            USD/THB:{" "}
            <strong className="tabular-nums text-foreground">
              ฿{usdThbRate.toFixed(2)}
            </strong>
          </span>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
          />
          {refreshing ? "Fetching Live Quotes..." : "Refresh Live Prices"}
        </Button>
      </div>

      {/* Category Pills + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                category === tab.id
                  ? "bg-violet-600 text-white shadow-xs"
                  : "border border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search symbol, name, sector..."
              className="h-9 w-56 pl-8 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyOwned((v) => !v)}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors",
              onlyOwned
                ? "border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                : "border-border bg-surface text-muted-foreground hover:text-foreground"
            )}
          >
            <Briefcase className="h-3.5 w-3.5" />
            Owned Only
          </button>
        </div>
      </div>

      {/* Market Table */}
      <div className="rounded-2xl border border-border bg-surface shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-muted/50 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("symbol")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Asset <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("price")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Price <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("changePct")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    24h Change <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("owned")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Your Position (Avg Cost &amp; P&amp;L){" "}
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">Source / Updated</th>
                <th className="px-4 py-3 text-right">Fav</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((a) => {
                const pos = a.dailyChangePct >= 0;
                const src = getPriceSourceLabel(a.priceSource);
                const meta = ASSET_TYPE_META[a.assetType];
                const hold = a.userHoldingSummary;
                const holdPos = (hold?.unrealizedPnlTHB ?? 0) >= 0;

                return (
                  <tr
                    key={a.id}
                    className="transition-colors hover:bg-surface-muted/40"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/markets/${encodeURIComponent(a.symbol)}`}
                        className="group block"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400">
                            {a.symbol}
                          </span>
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
                            style={{ backgroundColor: meta?.color ?? "#64748B" }}
                          >
                            {meta?.shortLabel ?? a.assetType}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {a.exchange}
                          </span>
                        </div>
                        <p className="mt-0.5 max-w-[230px] truncate text-[11px] text-muted-foreground">
                          {a.name}
                        </p>
                      </Link>
                    </td>

                    <td className="px-3 py-3 text-right tabular-nums">
                      <p className="font-bold text-foreground">
                        {formatCurrency(a.currentPrice, a.currency)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {a.currency}
                      </p>
                    </td>

                    <td className="px-3 py-3 text-right tabular-nums">
                      <p
                        className={cn(
                          "font-semibold",
                          pos
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        )}
                      >
                        {formatPercent(a.dailyChangePct, true)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatSignedCurrency(a.dailyChange, a.currency)}
                      </p>
                    </td>

                    <td className="px-3 py-3 tabular-nums">
                      {hold ? (
                        <Link
                          href={`/markets/${encodeURIComponent(a.symbol)}`}
                          className="block rounded-lg border border-violet-200/70 bg-violet-50/50 px-2.5 py-1.5 dark:border-violet-500/20 dark:bg-violet-500/10"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-foreground">
                              Avg {formatCurrency(hold.weightedAverageCostNative, a.currency)}
                            </span>
                            <span
                              className={cn(
                                "font-bold",
                                holdPos
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-red-600 dark:text-red-400"
                              )}
                            >
                              {formatSignedTHB(hold.unrealizedPnlTHB)} (
                              {formatPercent(hold.unrealizedReturnPct, true)})
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-muted-foreground">
                            Cost {formatTHB(hold.totalCostBasisTHB)} · Value{" "}
                            {formatTHB(hold.marketValueTHB)}
                          </p>
                        </Link>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          Not in portfolio
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          src.tone === "live"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : src.tone === "cached"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                        )}
                      >
                        {src.label}
                      </span>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {formatDateTime(a.lastPriceAt)}
                      </p>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <FavoriteButton
                        assetId={a.id}
                        symbol={a.symbol}
                        initialFavorite={Boolean(a.isFavorite)}
                      />
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-sm text-muted-foreground"
                  >
                    No market instruments match your search or filter.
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
