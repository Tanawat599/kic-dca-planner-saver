"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ASSET_TYPE_META,
  formatCurrency,
  formatDateTime,
  formatPercent,
  formatSignedCurrency,
  formatSignedTHB,
  getPriceSourceLabel,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AssetDTO, AssetTypeValue, FavoriteDTO } from "@/types/portfolio";

interface WatchlistClientProps {
  initialFavorites: FavoriteDTO[];
  allAssets: AssetDTO[];
}

export function WatchlistClient({
  initialFavorites,
  allAssets,
}: WatchlistClientProps) {
  const [favorites, setFavorites] = React.useState<FavoriteDTO[]>(initialFavorites);
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<AssetTypeValue | "ALL">("ALL");
  const [sortBy, setSortBy] = React.useState<"recent" | "symbol" | "changePct" | "price">("recent");
  const [selectedAddId, setSelectedAddId] = React.useState("");
  const [adding, setAdding] = React.useState(false);

  const favoriteIds = React.useMemo(
    () => new Set(favorites.map((f) => f.assetId)),
    [favorites]
  );

  const availableToAdd = React.useMemo(
    () => allAssets.filter((a) => !favoriteIds.has(a.id)),
    [allAssets, favoriteIds]
  );

  const refreshFavorites = async () => {
    const res = await fetch("/api/favorites", { cache: "no-store" });
    const json = await res.json();
    if (res.ok && json.success) {
      setFavorites(json.data.favorites);
    }
  };

  const handleAdd = async () => {
    if (!selectedAddId) return;
    setAdding(true);
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId: selectedAddId }),
      });
      if (!res.ok) throw new Error("Failed");
      setSelectedAddId("");
      await refreshFavorites();
      toast.success("Added asset to Watchlist");
    } catch {
      toast.error("Could not add favorite.");
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (assetId: string, symbol: string) => {
    const prev = favorites;
    setFavorites((curr) => curr.filter((f) => f.assetId !== assetId));
    try {
      const res = await fetch(`/api/favorites/${encodeURIComponent(assetId)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed");
      toast.success(`Removed ${symbol} from Watchlist`);
    } catch {
      setFavorites(prev);
      toast.error("Could not remove favorite.");
    }
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return favorites
      .filter((f) => {
        if (typeFilter !== "ALL" && f.asset.assetType !== typeFilter) return false;
        if (
          q &&
          !f.asset.symbol.toLowerCase().includes(q) &&
          !f.asset.name.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "symbol") return a.asset.symbol.localeCompare(b.asset.symbol);
        if (sortBy === "changePct") return b.asset.dailyChangePct - a.asset.dailyChangePct;
        if (sortBy === "price") return b.asset.currentPrice - a.asset.currentPrice;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [favorites, search, typeFilter, sortBy]);

  return (
    <div className="space-y-5">
      {/* Quick Add Favorite Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
          <span className="text-sm font-semibold text-foreground">
            {favorites.length} Watchlist Assets
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedAddId}
            onChange={(e) => setSelectedAddId(e.target.value)}
            className="h-9 min-w-[220px] rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground"
          >
            <option value="">Select asset to add to favorites...</option>
            {availableToAdd.map((a) => (
              <option key={a.id} value={a.id}>
                {a.symbol} — {a.name}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            onClick={handleAdd}
            disabled={!selectedAddId || adding}
            className="bg-violet-600 text-white hover:bg-violet-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Favorite
          </Button>
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search watchlist..."
            className="h-9 w-56 pl-8 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as AssetTypeValue | "ALL")}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
          >
            <option value="ALL">All Types</option>
            {Object.entries(ASSET_TYPE_META).map(([k, m]) => (
              <option key={k} value={k}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "recent" | "symbol" | "changePct" | "price")
            }
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
          >
            <option value="recent">Sort: Recently Added</option>
            <option value="symbol">Sort: Symbol (A–Z)</option>
            <option value="changePct">Sort: 24h Change (%)</option>
            <option value="price">Sort: Price (High–Low)</option>
          </select>
        </div>
      </div>

      {/* Watchlist Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <Star className="mx-auto h-8 w-8 text-muted-foreground/40" />
          <p className="mt-3 text-sm font-semibold text-foreground">
            No favorite assets found
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Add stocks, ETFs, mutual funds, gold, or forex above or from Market Explorer.
          </p>
          <div className="mt-4">
            <Button asChild size="sm" variant="outline">
              <Link href="/markets">Browse Market Explorer</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((fav) => {
            const a = fav.asset;
            const pos = a.dailyChangePct >= 0;
            const src = getPriceSourceLabel(a.priceSource);
            const meta = ASSET_TYPE_META[a.assetType];
            const hold = a.userHoldingSummary;

            return (
              <div
                key={fav.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-xs transition-colors hover:border-violet-300 dark:hover:border-violet-500/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/markets/${encodeURIComponent(a.symbol)}`}
                      className="min-w-0 group"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400">
                          {a.symbol}
                        </span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: meta?.color ?? "#64748B" }}
                        >
                          {meta?.shortLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {a.name}
                      </p>
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleRemove(a.id, a.symbol)}
                      aria-label={`Remove ${a.symbol} from watchlist`}
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between tabular-nums">
                    <p className="text-xl font-bold text-foreground">
                      {formatCurrency(a.currentPrice, a.currency)}
                    </p>
                    <p
                      className={cn(
                        "text-xs font-semibold",
                        pos
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      )}
                    >
                      {formatSignedCurrency(a.dailyChange, a.currency)} (
                      {formatPercent(a.dailyChangePct, true)})
                    </p>
                  </div>

                  {hold && (
                    <div className="mt-3 rounded-lg border border-violet-200/70 bg-violet-50/50 px-2.5 py-1.5 text-[11px] tabular-nums dark:border-violet-500/20 dark:bg-violet-500/10">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Owned · Avg {formatCurrency(hold.weightedAverageCostNative, a.currency)}
                        </span>
                        <span
                          className={cn(
                            "font-bold",
                            hold.unrealizedPnlTHB >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-red-600 dark:text-red-400"
                          )}
                        >
                          {formatSignedTHB(hold.unrealizedPnlTHB)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[10px] text-muted-foreground">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-semibold",
                      src.tone === "live"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                        : "bg-surface-muted text-muted-foreground"
                    )}
                  >
                    {src.label}
                  </span>
                  <span>{formatDateTime(a.lastPriceAt)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
