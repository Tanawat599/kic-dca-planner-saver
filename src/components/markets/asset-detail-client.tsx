"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  FlaskConical,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FavoriteButton } from "@/components/portfolio/favorite-button";
import { Button } from "@/components/ui/button";
import {
  ASSET_TYPE_META,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatPercent,
  formatQuantity,
  formatSignedCurrency,
  formatSignedTHB,
  formatTHB,
  getPriceSourceLabel,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AssetDetailDTO, TimeframeValue } from "@/types/portfolio";

const TIMEFRAMES: TimeframeValue[] = ["1W", "1M", "6M", "1Y", "ALL"];

interface AssetDetailClientProps {
  initialDetail: AssetDetailDTO;
}

export function AssetDetailClient({ initialDetail }: AssetDetailClientProps) {
  const [detail, setDetail] = React.useState(initialDetail);
  const [timeframe, setTimeframe] = React.useState<TimeframeValue>("1Y");
  const [loading, setLoading] = React.useState(false);
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const handleTimeframe = async (tf: TimeframeValue) => {
    setTimeframe(tf);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/markets/${encodeURIComponent(detail.asset.symbol)}?range=${tf}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (res.ok && json.success) {
        setDetail(json.data);
      }
    } finally {
      setLoading(false);
    }
  };

  const { asset, history, holdings, transactions } = detail;
  const isDailyPos = asset.dailyChangePct >= 0;
  const src = getPriceSourceLabel(asset.priceSource);
  const typeMeta = ASSET_TYPE_META[asset.assetType];

  const firstClose = history[0]?.close ?? asset.currentPrice;
  const lastClose = history[history.length - 1]?.close ?? asset.currentPrice;
  const periodChange = lastClose - firstClose;
  const periodChangePct = firstClose > 0 ? (periodChange / firstClose) * 100 : 0;
  const isPeriodPos = periodChange >= 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/markets"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Market Explorer
        </Link>
        <div className="flex items-center gap-2">
          <FavoriteButton
            assetId={asset.id}
            symbol={asset.symbol}
            initialFavorite={Boolean(asset.isFavorite)}
            showLabel
            size="md"
          />
          <Button
            asChild
            size="sm"
            className="bg-violet-600 text-white hover:bg-violet-700"
          >
            <Link href={`/simulated?assetId=${encodeURIComponent(asset.id)}`}>
              <FlaskConical className="h-3.5 w-3.5" />
              Simulate Buy / Sell
            </Link>
          </Button>
        </div>
      </div>

      {/* Asset Header Card */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                {asset.symbol}
              </h2>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                style={{ backgroundColor: typeMeta?.color ?? "#6D28D9" }}
              >
                {typeMeta?.label ?? asset.assetType}
              </span>
              <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                {asset.exchange} · {asset.currency}
              </span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                  src.tone === "live"
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                )}
              >
                {src.label}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              {asset.name}
            </p>
            {asset.description && (
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                {asset.description}
              </p>
            )}
          </div>

          <div className="sm:text-right tabular-nums">
            <p className="text-3xl font-bold tracking-tight text-foreground">
              {formatCurrency(asset.currentPrice, asset.currency)}
            </p>
            <div
              className={cn(
                "mt-1 inline-flex items-center gap-1 text-xs font-semibold",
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
              {formatSignedCurrency(asset.dailyChange, asset.currency)} (
              {formatPercent(asset.dailyChangePct, true)}) TODAY
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Last updated: {formatDateTime(asset.lastPriceAt)}
            </p>
          </div>
        </div>

        {/* Historical Price Chart */}
        <div className="mt-6 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs">
              <span className="font-semibold text-foreground">
                Historical Price ({timeframe})
              </span>{" "}
              <span
                className={cn(
                  "ml-1.5 font-semibold tabular-nums",
                  isPeriodPos
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                )}
              >
                {formatSignedCurrency(periodChange, asset.currency)} (
                {formatPercent(periodChangePct, true)})
              </span>
            </div>
            <div className="inline-flex items-center gap-1 rounded-lg bg-surface-muted/70 p-1">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => handleTimeframe(tf)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                    timeframe === tf
                      ? "bg-violet-600 text-white shadow-xs"
                      : "text-muted-foreground hover:bg-surface hover:text-foreground"
                  )}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div
            className={cn(
              "mt-4 h-72 w-full transition-opacity",
              loading && "opacity-60"
            )}
          >
            {isMounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={history}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="assetPriceFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor={isPeriodPos ? "#10B981" : "#EF4444"}
                        stopOpacity={0.25}
                      />
                      <stop
                        offset="95%"
                        stopColor={isPeriodPos ? "#10B981" : "#EF4444"}
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={36}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tickFormatter={(v) => formatCurrency(Number(v), asset.currency)}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    width={78}
                  />
                  <Tooltip
                    formatter={(v) => [
                      formatCurrency(Number(v), asset.currency),
                      "Close",
                    ]}
                    labelFormatter={(l) => formatDate(String(l))}
                    contentStyle={{
                      borderRadius: "12px",
                      borderColor: "var(--border)",
                      backgroundColor: "var(--surface)",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="close"
                    stroke={isPeriodPos ? "#10B981" : "#EF4444"}
                    strokeWidth={2.2}
                    fill="url(#assetPriceFill)"
                    dot={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full animate-pulse rounded-xl bg-surface-muted/50" />
            )}
          </div>
        </div>
      </div>

      {/* Your Holdings in This Asset */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-violet-600" />
          <h3 className="text-base font-semibold text-foreground">
            Your Holdings for {asset.symbol}
          </h3>
        </div>

        {holdings.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-muted/30 p-8 text-center">
            <p className="text-sm font-semibold text-foreground">
              You do not currently hold {asset.symbol}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add this asset to your watchlist or test buying it in a Simulated
              Portfolio to track average purchase price and P&amp;L.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Button
                asChild
                size="sm"
                className="bg-violet-600 text-white hover:bg-violet-700"
              >
                <Link href={`/simulated?assetId=${encodeURIComponent(asset.id)}`}>
                  Simulate Buying {asset.symbol}
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {holdings.map((h) => {
              const pos = h.unrealizedPnlTHB >= 0;
              return (
                <div
                  key={h.id}
                  className="rounded-xl border border-border bg-surface-muted/30 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {h.portfolioName}
                      </span>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        {h.portfolioType === "SIMULATED"
                          ? "SIMULATED"
                          : "DEMO DATA"}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "text-sm font-bold tabular-nums",
                        pos
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      )}
                    >
                      {formatSignedTHB(h.unrealizedPnlTHB)} (
                      {formatPercent(h.unrealizedReturnPct, true)})
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        Average Buy Price
                      </p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                        {formatCurrency(h.averageCostNative, h.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        Quantity Held
                      </p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                        {formatQuantity(h.quantity)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        Total Invested Capital
                      </p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                        {formatTHB(h.totalCostBasisTHB)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        Current Market Value
                      </p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                        {formatTHB(h.marketValueTHB)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        Realized P&amp;L
                      </p>
                      <p
                        className={cn(
                          "mt-0.5 text-sm font-bold tabular-nums",
                          h.realizedPnlTHB >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        )}
                      >
                        {formatSignedTHB(h.realizedPnlTHB)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transaction History for this Asset */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6">
        <h3 className="text-base font-semibold text-foreground">
          Transaction History ({transactions.length})
        </h3>
        {transactions.length === 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">
            No recorded transactions for {asset.symbol} yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2.5 pr-3">Date</th>
                  <th className="px-2 pb-2.5">Portfolio</th>
                  <th className="px-2 pb-2.5">Type</th>
                  <th className="px-2 pb-2.5 text-right">Qty</th>
                  <th className="px-2 pb-2.5 text-right">Price</th>
                  <th className="px-2 pb-2.5 text-right">Fee (THB)</th>
                  <th className="pl-2 pb-2.5 text-right">Total (THB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {formatDate(tx.executedAt)}
                    </td>
                    <td className="px-2 py-2.5 font-medium text-foreground">
                      {tx.portfolioName}
                    </td>
                    <td className="px-2 py-2.5">
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[10px] font-bold",
                          tx.type === "BUY"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : tx.type === "SELL"
                              ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300"
                              : "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                        )}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      {tx.quantity > 0 ? formatQuantity(tx.quantity) : "—"}
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      {tx.price > 0
                        ? formatCurrency(tx.price, asset.currency)
                        : "—"}
                    </td>
                    <td className="px-2 py-2.5 text-right text-muted-foreground">
                      {formatTHB(tx.fee)}
                    </td>
                    <td className="pl-2 py-2.5 text-right font-semibold text-foreground">
                      {formatTHB(tx.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
