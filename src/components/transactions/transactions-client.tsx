"use client";

import * as React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  formatCurrency,
  formatDate,
  formatQuantity,
  formatSignedTHB,
  formatTHB,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  PortfolioSummaryDTO,
  TransactionDTO,
  TransactionTypeValue,
} from "@/types/portfolio";

interface TransactionsClientProps {
  initialTransactions: TransactionDTO[];
  portfolios: PortfolioSummaryDTO[];
}

export function TransactionsClient({
  initialTransactions,
  portfolios,
}: TransactionsClientProps) {
  const [portfolioFilter, setPortfolioFilter] = React.useState("ALL");
  const [typeFilter, setTypeFilter] = React.useState<TransactionTypeValue | "ALL">("ALL");
  const [search, setSearch] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialTransactions.filter((tx) => {
      if (portfolioFilter !== "ALL" && tx.portfolioId !== portfolioFilter) return false;
      if (typeFilter !== "ALL" && tx.type !== typeFilter) return false;
      if (
        q &&
        !(tx.assetSymbol ?? "").toLowerCase().includes(q) &&
        !(tx.assetName ?? "").toLowerCase().includes(q) &&
        !(tx.notes ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [initialTransactions, portfolioFilter, typeFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search symbol or notes..."
            className="h-9 w-56 pl-8 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={portfolioFilter}
            onChange={(e) => setPortfolioFilter(e.target.value)}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
          >
            <option value="ALL">All Portfolios</option>
            {portfolios.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as TransactionTypeValue | "ALL")
            }
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
          >
            <option value="ALL">All Types</option>
            <option value="BUY">BUY</option>
            <option value="SELL">SELL</option>
            <option value="DEPOSIT">DEPOSIT</option>
            <option value="WITHDRAWAL">WITHDRAWAL</option>
            <option value="DIVIDEND">DIVIDEND</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-muted/50 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Date</th>
                <th className="px-3 py-3">Portfolio</th>
                <th className="px-3 py-3">Type</th>
                <th className="px-3 py-3">Asset</th>
                <th className="px-3 py-3 text-right">Qty</th>
                <th className="px-3 py-3 text-right">Price</th>
                <th className="px-3 py-3 text-right">Fee (THB)</th>
                <th className="px-3 py-3 text-right">Total (THB)</th>
                <th className="px-4 py-3 text-right">Realized P&amp;L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
              {filtered.map((tx) => (
                <tr key={tx.id} className="hover:bg-surface-muted/40">
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                    {formatDate(tx.executedAt)}
                  </td>
                  <td className="px-3 py-3 font-medium text-foreground">
                    <span className="block max-w-[180px] truncate">
                      {tx.portfolioName}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[10px] font-bold",
                        tx.type === "BUY"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                          : tx.type === "SELL"
                            ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300"
                            : tx.type === "DEPOSIT"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                              : tx.type === "WITHDRAWAL"
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                : "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                      )}
                    >
                      {tx.type}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    {tx.assetSymbol ? (
                      <Link
                        href={`/markets/${encodeURIComponent(tx.assetSymbol)}`}
                        className="font-semibold text-foreground hover:text-violet-600 dark:hover:text-violet-400"
                      >
                        {tx.assetSymbol}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">Cash (THB)</span>
                    )}
                    {tx.notes && (
                      <p className="max-w-[180px] truncate text-[10px] text-muted-foreground">
                        {tx.notes}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right">
                    {tx.quantity > 0 ? formatQuantity(tx.quantity) : "—"}
                  </td>
                  <td className="px-3 py-3 text-right">
                    {tx.price > 0
                      ? formatCurrency(tx.price, tx.assetCurrency ?? "THB")
                      : "—"}
                  </td>
                  <td className="px-3 py-3 text-right text-muted-foreground">
                    {formatTHB(tx.fee)}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-foreground">
                    {formatTHB(tx.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {tx.realizedPnl !== null ? (
                      <span
                        className={cn(
                          "font-semibold",
                          tx.realizedPnl >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        )}
                      >
                        {formatSignedTHB(tx.realizedPnl)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No transactions match your current filter.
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
