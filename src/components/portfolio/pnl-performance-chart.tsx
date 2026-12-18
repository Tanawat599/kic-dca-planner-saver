"use client";

import * as React from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatDate,
  formatPercent,
  formatSignedTHB,
  formatTHB,
  formatTHBCompact,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SnapshotDTO, TimeframeValue } from "@/types/portfolio";

const TIMEFRAMES: TimeframeValue[] = ["1W", "1M", "6M", "1Y", "ALL"];

type ChartMode = "VALUE" | "PNL" | "RETURN";

interface PnlPerformanceChartProps {
  snapshots: SnapshotDTO[];
  timeframe: TimeframeValue;
  onTimeframeChange: (tf: TimeframeValue) => void;
  periodPerformance: {
    startDate: string | null;
    endDate: string | null;
    currentValue: number;
    investedCapital: number;
    profitLossTHB: number;
    returnPct: number;
    periodChangeTHB: number;
    periodChangePct: number;
  };
  loading?: boolean;
}

function formatAxisDate(dateStr: string, tf: TimeframeValue): string {
  const d = new Date(dateStr);
  if (tf === "1W" || tf === "1M") {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
    }).format(d);
  }
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "2-digit",
  }).format(d);
}

export function PnlPerformanceChart({
  snapshots,
  timeframe,
  onTimeframeChange,
  periodPerformance,
  loading = false,
}: PnlPerformanceChartProps) {
  const [mode, setMode] = React.useState<ChartMode>("VALUE");
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const isPositive = periodPerformance.profitLossTHB >= 0;

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6">
      {/* Top Controls Row (Portseido-inspired pill bar) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Chart Mode Pills */}
        <div className="inline-flex w-fit items-center rounded-full bg-surface-muted p-1">
          {(
            [
              { id: "VALUE", label: "Value vs Capital" },
              { id: "PNL", label: "P&L (THB)" },
              { id: "RETURN", label: "Return (%)" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                mode === tab.id
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Timeframe Zoom Pills */}
        <div className="flex items-center gap-2">
          <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
            Zoom
          </span>
          <div className="inline-flex items-center gap-1 rounded-lg bg-surface-muted/70 p-1">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => onTimeframeChange(tf)}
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
      </div>

      {/* Period KPI Strip: Portfolio Value, Invested Capital, Profit/Loss, Return % */}
      <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface-muted/40 p-3.5 sm:grid-cols-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Portfolio Value
          </p>
          <p className="mt-1 text-base font-bold tabular-nums text-foreground sm:text-lg">
            {formatTHB(periodPerformance.currentValue)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Invested Capital
          </p>
          <p className="mt-1 text-base font-bold tabular-nums text-foreground sm:text-lg">
            {formatTHB(periodPerformance.investedCapital)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Profit / Loss ({timeframe})
          </p>
          <p
            className={cn(
              "mt-1 text-base font-bold tabular-nums sm:text-lg",
              isPositive
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            )}
          >
            {formatSignedTHB(periodPerformance.profitLossTHB)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Total Return (%)
          </p>
          <p
            className={cn(
              "mt-1 text-base font-bold tabular-nums sm:text-lg",
              isPositive
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            )}
          >
            {formatPercent(periodPerformance.returnPct, true)}
          </p>
        </div>
      </div>

      {/* Legend + Date Range */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-4">
          {mode === "VALUE" && (
            <>
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <span className="h-0.5 w-3.5 rounded-full bg-violet-600" />
                Portfolio Value
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-slate-300 dark:bg-slate-600" />
                Invested Capital
              </span>
            </>
          )}
          {mode === "PNL" && (
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <span className="h-0.5 w-3.5 rounded-full bg-emerald-500" />
              Cumulative Profit / Loss (THB)
            </span>
          )}
          {mode === "RETURN" && (
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <span className="h-0.5 w-3.5 rounded-full bg-indigo-500" />
              Cumulative Return (%)
            </span>
          )}
        </div>
        {periodPerformance.startDate && periodPerformance.endDate && (
          <span className="tabular-nums text-[11px]">
            {periodPerformance.startDate} → {periodPerformance.endDate}
          </span>
        )}
      </div>

      {/* Chart Canvas */}
      <div
        className={cn(
          "mt-3 h-72 w-full transition-opacity sm:h-80",
          loading && "opacity-60"
        )}
      >
        {snapshots.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
            No historical snapshots available yet.
          </div>
        ) : !isMounted ? (
          <div className="h-full w-full animate-pulse rounded-xl bg-surface-muted/50" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={snapshots}
              margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="capitalFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#94A3B8" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#94A3B8" stopOpacity={0.04} />
                </linearGradient>
                <linearGradient id="pnlFill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={isPositive ? "#10B981" : "#EF4444"}
                    stopOpacity={0.25}
                  />
                  <stop
                    offset="95%"
                    stopColor={isPositive ? "#10B981" : "#EF4444"}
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
                tickFormatter={(v) => formatAxisDate(String(v), timeframe)}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                minTickGap={36}
              />
              <YAxis
                tickFormatter={(v) =>
                  mode === "RETURN"
                    ? `${Number(v).toFixed(0)}%`
                    : formatTHBCompact(Number(v))
                }
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const pt = payload[0].payload as SnapshotDTO;
                  const pos = pt.profitLoss >= 0;
                  return (
                    <div className="rounded-xl border border-border bg-surface p-3 text-xs shadow-lg">
                      <p className="font-semibold text-foreground">
                        {formatDate(pt.date)}
                      </p>
                      <div className="mt-2 space-y-1 tabular-nums">
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-muted-foreground">
                            Portfolio Value
                          </span>
                          <span className="font-semibold text-foreground">
                            {formatTHB(pt.totalValue)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-muted-foreground">
                            Invested Capital
                          </span>
                          <span className="font-medium text-foreground">
                            {formatTHB(pt.investedCapital)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-6 border-t border-border pt-1">
                          <span className="text-muted-foreground">
                            Profit / Loss
                          </span>
                          <span
                            className={cn(
                              "font-semibold",
                              pos
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-red-600 dark:text-red-400"
                            )}
                          >
                            {formatSignedTHB(pt.profitLoss)} (
                            {formatPercent(pt.returnPct, true)})
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />

              {mode === "VALUE" && (
                <>
                  <Area
                    type="monotone"
                    dataKey="investedCapital"
                    stroke="#94A3B8"
                    strokeWidth={1.5}
                    fill="url(#capitalFill)"
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="totalValue"
                    stroke="#6D28D9"
                    strokeWidth={2.4}
                    dot={false}
                    activeDot={{ r: 4, fill: "#6D28D9" }}
                    isAnimationActive={false}
                  />
                </>
              )}

              {mode === "PNL" && (
                <>
                  <ReferenceLine y={0} stroke="var(--border)" strokeDasharray="4 4" />
                  <Area
                    type="monotone"
                    dataKey="profitLoss"
                    stroke={isPositive ? "#10B981" : "#EF4444"}
                    strokeWidth={2.2}
                    fill="url(#pnlFill)"
                    dot={false}
                    isAnimationActive={false}
                  />
                </>
              )}

              {mode === "RETURN" && (
                <>
                  <ReferenceLine y={0} stroke="var(--border)" strokeDasharray="4 4" />
                  <Line
                    type="monotone"
                    dataKey="returnPct"
                    stroke="#4F46E5"
                    strokeWidth={2.2}
                    dot={false}
                    activeDot={{ r: 4, fill: "#4F46E5" }}
                    isAnimationActive={false}
                  />
                </>
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
