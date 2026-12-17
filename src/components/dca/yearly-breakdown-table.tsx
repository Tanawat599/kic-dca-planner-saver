"use client";

import type { YearlyBreakdownItem } from "@/types/dca";
import { formatTHB } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface YearlyBreakdownTableProps {
  data: YearlyBreakdownItem[];
}

export function YearlyBreakdownTable({ data }: YearlyBreakdownTableProps) {
  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-base font-semibold tracking-tight text-foreground">
          Yearly Breakdown Schedule
        </h4>
        <p className="text-xs text-muted-foreground">
          Accumulated values measured at each 12-month compounding interval (THB)
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="max-h-[420px] overflow-y-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-surface-muted/95 backdrop-blur-xs">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[100px]">Year</TableHead>
                <TableHead className="text-right">
                  Total Principal Invested
                </TableHead>
                <TableHead className="text-right">Portfolio Value</TableHead>
                <TableHead className="text-right">Compound Profit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row) => {
                const isPositive = row.compoundProfit > 0;
                const isNegative = row.compoundProfit < 0;
                const returnPct =
                  row.totalPrincipal > 0
                    ? (row.compoundProfit / row.totalPrincipal) * 100
                    : 0;

                return (
                  <TableRow key={row.year}>
                    <TableCell className="font-medium text-foreground">
                      Year {row.year}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {formatTHB(row.totalPrincipal)}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums text-foreground">
                      {formatTHB(row.portfolioValue)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <span
                        className={`font-medium ${
                          isPositive
                            ? "text-[#059669] dark:text-[#34D399]"
                            : isNegative
                              ? "text-[#DC2626] dark:text-[#F87171]"
                              : "text-muted-foreground"
                        }`}
                      >
                        {isPositive ? "+" : ""}
                        {formatTHB(row.compoundProfit)}
                      </span>
                      <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">
                        ({returnPct >= 0 ? "+" : ""}
                        {returnPct.toFixed(1)}%)
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
