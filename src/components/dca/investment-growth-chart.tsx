"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { YearlyBreakdownItem } from "@/types/dca";
import { formatTHB, formatTHBCompact } from "@/lib/format";

interface InvestmentGrowthChartProps {
  data: YearlyBreakdownItem[];
  initialInvestment?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    dataKey?: string;
    payload?: YearlyBreakdownItem;
  }>;
  label?: number | string;
}

function ChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const row = payload[0]?.payload;
  if (!row) return null;

  const isNegativeProfit = row.compoundProfit < 0;

  return (
    <div className="min-w-[220px] rounded-xl border border-border bg-surface p-3.5 text-xs shadow-md">
      <p className="mb-2 font-semibold text-foreground">
        {Number(label) === 0 ? "Start (Year 0)" : `Year ${label}`}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
            Total Portfolio Value
          </span>
          <span className="font-semibold tabular-nums text-foreground">
            {formatTHB(row.portfolioValue)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-[#0B1F3A] dark:bg-[#94A3B8]" />
            Total Principal Invested
          </span>
          <span className="font-medium tabular-nums text-foreground">
            {formatTHB(row.totalPrincipal)}
          </span>
        </div>
        <div className="my-1.5 border-t border-border" />
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Compound Profit</span>
          <span
            className={`font-semibold tabular-nums ${
              isNegativeProfit
                ? "text-[#DC2626] dark:text-[#F87171]"
                : "text-[#059669] dark:text-[#34D399]"
            }`}
          >
            {row.compoundProfit >= 0 ? "+" : ""}
            {formatTHB(row.compoundProfit)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function InvestmentGrowthChart({
  data,
  initialInvestment = 0,
}: InvestmentGrowthChartProps) {
  const chartData = React.useMemo(() => {
    const startPoint: YearlyBreakdownItem = {
      year: 0,
      totalPrincipal: initialInvestment,
      portfolioValue: initialInvestment,
      compoundProfit: 0,
    };
    return [startPoint, ...data];
  }, [data, initialInvestment]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h4 className="text-base font-semibold tracking-tight text-foreground">
            Your Investment Growth
          </h4>
          <p className="text-xs text-muted-foreground">
            Projected total portfolio value compared against cumulative invested
            principal (THB)
          </p>
        </div>
      </div>

      <div className="h-[340px] w-full pt-2 sm:h-[380px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
          >
            <defs>
              <linearGradient id="portfolioValueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="principalFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#64748B" stopOpacity={0.14} />
                <stop offset="95%" stopColor="#64748B" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--border)"
            />
            <XAxis
              dataKey="year"
              tickFormatter={(val) => (val === 0 ? "Start" : `Yr ${val}`)}
              tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
              axisLine={{ stroke: "var(--border)" }}
              tickLine={false}
              minTickGap={16}
            />
            <YAxis
              tickFormatter={(val: number) => formatTHBCompact(val)}
              tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
              axisLine={false}
              tickLine={false}
              width={76}
            />
            <Tooltip content={<ChartTooltip />} />
            <Legend
              verticalAlign="top"
              align="right"
              iconType="circle"
              wrapperStyle={{ fontSize: "12px", paddingBottom: "12px" }}
            />
            <Area
              type="monotone"
              dataKey="portfolioValue"
              name="Total Portfolio Value"
              stroke="#2563EB"
              strokeWidth={2.5}
              fill="url(#portfolioValueFill)"
              activeDot={{ r: 5, fill: "#2563EB", stroke: "#FFFFFF", strokeWidth: 2 }}
              animationDuration={500}
            />
            <Area
              type="monotone"
              dataKey="totalPrincipal"
              name="Total Principal Invested"
              stroke="#0B1F3A"
              strokeWidth={2}
              strokeDasharray="5 4"
              fill="url(#principalFill)"
              activeDot={{ r: 4, fill: "#0B1F3A", stroke: "#FFFFFF", strokeWidth: 2 }}
              animationDuration={500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
