"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatPercent, formatTHB } from "@/lib/format";
import type { AllocationSliceDTO } from "@/types/portfolio";

interface AllocationChartProps {
  slices: AllocationSliceDTO[];
  title?: string;
}

export function AllocationChart({
  slices,
  title = "Asset Allocation",
}: AllocationChartProps) {
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <span className="text-xs text-muted-foreground">
          {slices.length} categories
        </span>
      </div>

      {slices.length === 0 ? (
        <div className="mt-6 flex h-44 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
          No assets allocated yet.
        </div>
      ) : (
        <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
          <div className="h-48 w-full">
            {isMounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="valueTHB"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={2}
                    isAnimationActive={false}
                  >
                    {slices.map((slice) => (
                      <Cell key={slice.key} fill={slice.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatTHB(Number(value))}
                    contentStyle={{
                      borderRadius: "12px",
                      borderColor: "var(--border)",
                      backgroundColor: "var(--surface)",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full animate-pulse rounded-full bg-surface-muted/50" />
            )}
          </div>

          <div className="space-y-2.5">
            {slices.map((slice) => (
              <div key={slice.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate">{slice.label}</span>
                  </span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {formatPercent(slice.weightPct)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted mr-3">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, slice.weightPct)}%`,
                        backgroundColor: slice.color,
                      }}
                    />
                  </div>
                  <span className="tabular-nums">{formatTHB(slice.valueTHB)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
