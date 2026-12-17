"use client";

import * as React from "react";
import {
  Info,
  LineChart as LineChartIcon,
  Table2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type { DcaCalculationResult } from "@/types/dca";
import { formatTHB } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InvestmentGrowthChart } from "@/components/dca/investment-growth-chart";
import { YearlyBreakdownTable } from "@/components/dca/yearly-breakdown-table";

interface ResultsPanelProps {
  result: DcaCalculationResult;
  initialInvestment?: number;
  headerAction?: React.ReactNode;
  compact?: boolean;
}

export function ResultsPanel({
  result,
  initialInvestment = 0,
  headerAction,
  compact = false,
}: ResultsPanelProps) {
  const [viewMode, setViewMode] = React.useState<"chart" | "table">("chart");

  const isNegativeProfit = result.compoundProfit < 0;
  const isPositiveProfit = result.compoundProfit > 0;
  const profitPercent =
    result.totalPrincipal > 0
      ? (result.compoundProfit / result.totalPrincipal) * 100
      : 0;

  const principalShare =
    result.totalValue > 0
      ? Math.min(100, Math.max(0, (result.totalPrincipal / result.totalValue) * 100))
      : 100;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-foreground">
            Projected Investment Summary
          </h3>
          <p className="text-xs text-muted-foreground">
            Hypothetical projection calculated via monthly compounding. Not
            guaranteed returns.
          </p>
        </div>
        {headerAction}
      </div>

      {/* 3 Primary Metric Cards */}
      <div
        className={
          compact
            ? "grid gap-4 sm:grid-cols-2"
            : "grid gap-4 md:grid-cols-3"
        }
      >
        {/* Highlighted Primary Metric: Total Portfolio Value */}
        <Card
          className={`border-[#0B1F3A] bg-[#0B1F3A] text-white shadow-sm dark:border-[#2563EB]/60 dark:bg-[#0F2447] ${
            compact ? "sm:col-span-2" : "md:order-3"
          }`}
        >
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-300">
                Total Portfolio Value
              </span>
              <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[#34D399]">
                Projected
              </span>
            </div>
            <p
              className={`mt-2.5 font-bold tracking-tight tabular-nums text-white ${
                compact ? "text-2xl sm:text-3xl" : "text-xl xl:text-2xl"
              }`}
            >
              {formatTHB(result.totalValue)}
            </p>
            <p className="mt-1.5 text-xs text-slate-300">
              Final projected value after{" "}
              <span className="font-medium text-white">
                {result.yearlyBreakdown.length}{" "}
                {result.yearlyBreakdown.length === 1 ? "year" : "years"}
              </span>
            </p>
          </CardContent>
        </Card>

        {/* Total Principal Invested */}
        <Card className={compact ? "" : "md:order-1"}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Total Principal Invested
              </span>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-foreground">
                <Wallet className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2.5 text-xl font-bold tracking-tight tabular-nums text-foreground xl:text-2xl">
              {formatTHB(result.totalPrincipal)}
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Initial lump sum + all monthly contributions
            </p>
          </CardContent>
        </Card>

        {/* Compound Profit */}
        <Card className={compact ? "" : "md:order-2"}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Compound Profit
              </span>
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  isNegativeProfit
                    ? "bg-[#DC2626]/10 text-[#DC2626] dark:text-[#F87171]"
                    : "bg-[#10B981]/10 text-[#059669] dark:text-[#34D399]"
                }`}
              >
                {isNegativeProfit ? (
                  <TrendingDown className="h-4 w-4" />
                ) : (
                  <TrendingUp className="h-4 w-4" />
                )}
              </div>
            </div>
            <p
              className={`mt-2.5 text-xl font-bold tracking-tight tabular-nums xl:text-2xl ${
                isPositiveProfit
                  ? "text-[#059669] dark:text-[#34D399]"
                  : isNegativeProfit
                    ? "text-[#DC2626] dark:text-[#F87171]"
                    : "text-foreground"
              }`}
            >
              {`${isPositiveProfit ? "+" : ""}${formatTHB(result.compoundProfit)}`}
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
              {`${profitPercent >= 0 ? "+" : ""}${profitPercent.toFixed(2)}% cumulative return on principal`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Composition Bar (Principal vs Growth) for positive returns */}
      {result.compoundProfit > 0 && result.totalValue > 0 && (
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-foreground">
              Projected Portfolio Composition
            </span>
            <div className="flex items-center gap-4 text-muted-foreground tabular-nums">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0B1F3A] dark:bg-[#64748B]" />
                Principal {principalShare.toFixed(1)}%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#10B981]" />
                Compound Growth {(100 - principalShare).toFixed(1)}%
              </span>
            </div>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="bg-[#0B1F3A] transition-all duration-500 dark:bg-[#64748B]"
              style={{ width: `${principalShare}%` }}
            />
            <div
              className="bg-[#10B981] transition-all duration-500"
              style={{ width: `${100 - principalShare}%` }}
            />
          </div>
        </div>
      )}

      {/* Chart / Table Toggle Card */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <Tabs
            value={viewMode}
            onValueChange={(value) => setViewMode(value as "chart" | "table")}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <TabsList aria-label="Switch between chart and table view">
                <TabsTrigger value="chart">
                  <LineChartIcon className="h-3.5 w-3.5" />
                  Chart View
                </TabsTrigger>
                <TabsTrigger value="table">
                  <Table2 className="h-3.5 w-3.5" />
                  Table View
                </TabsTrigger>
              </TabsList>

              <span className="text-xs text-muted-foreground">
                {result.yearlyBreakdown.length} annual checkpoints
              </span>
            </div>

            <TabsContent value="chart" className="mt-5">
              <InvestmentGrowthChart
                data={result.yearlyBreakdown}
                initialInvestment={initialInvestment}
              />
            </TabsContent>

            <TabsContent value="table" className="mt-5">
              <YearlyBreakdownTable data={result.yearlyBreakdown} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Projection Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted/60 px-4 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <p className="leading-relaxed">
          <span className="font-semibold text-foreground">
            Projection Notice:
          </span>{" "}
          These results are hypothetical estimates assuming a constant effective
          monthly return rate derived from your expected annual return, with
          monthly contributions added at the end of each month. Actual market
          performance fluctuates and returns are not guaranteed.
        </p>
      </div>
    </div>
  );
}
