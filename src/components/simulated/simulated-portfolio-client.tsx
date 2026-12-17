"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  FlaskConical,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { AllocationChart } from "@/components/portfolio/allocation-chart";
import { PnlPerformanceChart } from "@/components/portfolio/pnl-performance-chart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ASSET_TYPE_META,
  formatCurrency,
  formatDate,
  formatPercent,
  formatQuantity,
  formatSignedTHB,
  formatTHB,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  AssetDTO,
  PortfolioDetailDTO,
  PortfolioSummaryDTO,
  TimeframeValue,
} from "@/types/portfolio";

interface SimulatedPortfolioClientProps {
  initialPortfolios: PortfolioSummaryDTO[];
  initialDetail: PortfolioDetailDTO | null;
  assets: AssetDTO[];
  usdThbRate: number;
  preselectedAssetId?: string;
}

export function SimulatedPortfolioClient({
  initialPortfolios,
  initialDetail,
  assets,
  usdThbRate,
  preselectedAssetId,
}: SimulatedPortfolioClientProps) {
  const [portfolios, setPortfolios] =
    React.useState<PortfolioSummaryDTO[]>(initialPortfolios);
  const [detail, setDetail] = React.useState<PortfolioDetailDTO | null>(
    initialDetail
  );
  const [selectedPortfolioId, setSelectedPortfolioId] = React.useState(
    initialDetail?.id ?? initialPortfolios[0]?.id ?? ""
  );
  const [timeframe, setTimeframe] = React.useState<TimeframeValue>("ALL");
  const [loadingDetail, setLoadingDetail] = React.useState(false);

  // Create portfolio modal state
  const [showCreateForm, setShowCreateForm] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newDesc, setNewDesc] = React.useState("");
  const [newCash, setNewCash] = React.useState("500000");
  const [creating, setCreating] = React.useState(false);

  // Trade / Cash form state
  const [actionTab, setActionTab] = React.useState<
    "BUY" | "SELL" | "DEPOSIT" | "WITHDRAWAL"
  >("BUY");
  const initialAsset =
    (preselectedAssetId && assets.find((a) => a.id === preselectedAssetId)) ||
    assets[0] ||
    null;

  const [selectedAssetId, setSelectedAssetId] = React.useState(
    initialAsset?.id ?? ""
  );
  const [quantity, setQuantity] = React.useState("10");
  const [price, setPrice] = React.useState(
    initialAsset ? String(initialAsset.currentPrice) : ""
  );
  const [fee, setFee] = React.useState("50");
  const [cashAmount, setCashAmount] = React.useState("100000");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const selectedAsset = React.useMemo(
    () => assets.find((a) => a.id === selectedAssetId) ?? null,
    [assets, selectedAssetId]
  );

  const handleAssetChange = (nextAssetId: string) => {
    setSelectedAssetId(nextAssetId);
    const nextAsset = assets.find((a) => a.id === nextAssetId);
    if (nextAsset) {
      setPrice(String(nextAsset.currentPrice));
    }
  };

  const currentHoldingForSelected = React.useMemo(() => {
    if (!detail || !selectedAssetId) return null;
    return detail.holdings.find((h) => h.assetId === selectedAssetId) ?? null;
  }, [detail, selectedAssetId]);

  const refreshAll = React.useCallback(
    async (targetPortfolioId?: string, tf: TimeframeValue = timeframe) => {
      setLoadingDetail(true);
      try {
        const listRes = await fetch("/api/portfolios?type=SIMULATED", {
          cache: "no-store",
        });
        const listJson = await listRes.json();
        const nextList: PortfolioSummaryDTO[] =
          listRes.ok && listJson.success ? listJson.data.portfolios : [];
        setPortfolios(nextList);

        const idToLoad =
          targetPortfolioId && nextList.some((p) => p.id === targetPortfolioId)
            ? targetPortfolioId
            : nextList[0]?.id ?? "";

        setSelectedPortfolioId(idToLoad);

        if (idToLoad) {
          const detailRes = await fetch(
            `/api/portfolios/${encodeURIComponent(idToLoad)}?range=${tf}`,
            { cache: "no-store" }
          );
          const detailJson = await detailRes.json();
          if (detailRes.ok && detailJson.success) {
            setDetail(detailJson.data);
          }
        } else {
          setDetail(null);
        }
      } finally {
        setLoadingDetail(false);
      }
    },
    [timeframe]
  );

  const handleSelectPortfolio = async (id: string) => {
    setSelectedPortfolioId(id);
    setLoadingDetail(true);
    try {
      const res = await fetch(
        `/api/portfolios/${encodeURIComponent(id)}?range=${timeframe}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (res.ok && json.success) setDetail(json.data);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleTimeframe = async (tf: TimeframeValue) => {
    setTimeframe(tf);
    if (!selectedPortfolioId) return;
    setLoadingDetail(true);
    try {
      const res = await fetch(
        `/api/portfolios/${encodeURIComponent(selectedPortfolioId)}?range=${tf}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (res.ok && json.success) setDetail(json.data);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCreatePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error("Please enter a portfolio name.");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/portfolios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          description: newDesc.trim(),
          initialCash: Number(newCash) || 0,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to create portfolio");
      }
      toast.success(`Created simulated portfolio "${json.data.name}"`);
      setNewName("");
      setNewDesc("");
      setNewCash("500000");
      setShowCreateForm(false);
      await refreshAll(json.data.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Creation failed.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeletePortfolio = async () => {
    if (!detail) return;
    if (
      !window.confirm(
        `Delete simulated portfolio "${detail.name}" and all its paper-trading history?`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(
        `/api/portfolios/${encodeURIComponent(detail.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Delete failed");
      toast.success(`Deleted "${detail.name}"`);
      await refreshAll();
    } catch {
      toast.error("Could not delete portfolio.");
    }
  };

  // Compute trade preview
  const fxRate =
    selectedAsset?.currency === "USD" ? usdThbRate : 1;
  const qtyNum = Number(quantity) || 0;
  const priceNum = Number(price) || 0;
  const feeNum = Number(fee) || 0;
  const estimatedGrossTHB = qtyNum * priceNum * fxRate;
  const estimatedTotalTHB =
    actionTab === "BUY"
      ? estimatedGrossTHB + feeNum
      : Math.max(0, estimatedGrossTHB - feeNum);

  const insufficientCash =
    detail !== null &&
    ((actionTab === "BUY" && estimatedTotalTHB > detail.cashBalanceTHB) ||
      (actionTab === "WITHDRAWAL" &&
        (Number(cashAmount) || 0) > detail.cashBalanceTHB));

  const insufficientQty =
    actionTab === "SELL" &&
    qtyNum > (currentHoldingForSelected?.quantity ?? 0);

  const handleExecute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSubmitting(true);

    try {
      const payload =
        actionTab === "BUY" || actionTab === "SELL"
          ? {
              portfolioId: detail.id,
              type: actionTab,
              assetId: selectedAssetId,
              quantity: qtyNum,
              price: priceNum,
              exchangeRate: fxRate,
              fee: feeNum,
              notes: notes.trim() || `Simulated ${actionTab} order`,
            }
          : {
              portfolioId: detail.id,
              type: actionTab,
              amountTHB: Number(cashAmount) || 0,
              fee: 0,
              notes: notes.trim() || `Simulated virtual ${actionTab.toLowerCase()}`,
            };

      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Order execution failed");
      }

      toast.success(
        actionTab === "BUY" || actionTab === "SELL"
          ? `Simulated ${actionTab} executed for ${selectedAsset?.symbol}`
          : `Virtual ${actionTab.toLowerCase()} of ${formatTHB(Number(cashAmount))} completed`
      );
      setNotes("");
      await refreshAll(detail.id, timeframe);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Transaction failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Clear SIMULATED / PAPER TRADING Banner */}
      <div className="flex flex-col gap-3 rounded-xl border border-violet-300 bg-violet-50/90 px-4 py-3 text-violet-950 sm:flex-row sm:items-center sm:justify-between dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-100">
        <div className="flex items-center gap-2.5 text-sm">
          <FlaskConical className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
          <p>
            <span className="font-bold">SIMULATED / PAPER TRADING MODE.</span>{" "}
            <span className="text-violet-900/85 dark:text-violet-200/85">
              All trades use virtual THB cash with real decimal-safe average cost,
              fees, realized/unrealized P&amp;L, and database persistence.
            </span>
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setShowCreateForm((v) => !v)}
          className="shrink-0 bg-violet-600 text-white hover:bg-violet-700"
        >
          <Plus className="h-4 w-4" />
          New Simulated Portfolio
        </Button>
      </div>

      {/* Create Simulated Portfolio Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreatePortfolio}
          className="rounded-2xl border border-violet-300 bg-surface p-5 shadow-xs dark:border-violet-500/40"
        >
          <h3 className="text-sm font-bold text-foreground">
            Create New Simulated Portfolio (Paper Trading)
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="sim-name" className="text-xs">
                Portfolio Name
              </Label>
              <Input
                id="sim-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., US Tech Growth Paper"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sim-cash" className="text-xs">
                Starting Virtual Cash (THB)
              </Label>
              <Input
                id="sim-cash"
                type="number"
                min="0"
                step="1000"
                value={newCash}
                onChange={(e) => setNewCash(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sim-desc" className="text-xs">
                Strategy Note (Optional)
              </Label>
              <Input
                id="sim-desc"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="e.g., 70% ETF / 30% Gold"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowCreateForm(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={creating}
              className="bg-violet-600 text-white hover:bg-violet-700"
            >
              {creating ? "Creating..." : "Create Portfolio"}
            </Button>
          </div>
        </form>
      )}

      {/* Portfolio Selector Bar */}
      {portfolios.length > 0 && detail ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {portfolios.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPortfolio(p.id)}
                  className={cn(
                    "rounded-xl border px-3.5 py-2 text-left text-xs transition-all",
                    p.id === selectedPortfolioId
                      ? "border-violet-600 bg-violet-50 text-violet-900 shadow-xs dark:bg-violet-500/15 dark:text-violet-200"
                      : "border-border bg-surface text-muted-foreground hover:border-violet-300 hover:text-foreground"
                  )}
                >
                  <p className="font-bold">{p.name}</p>
                  <p className="mt-0.5 tabular-nums text-[11px] opacity-85">
                    {formatTHB(p.totalValueTHB)} ·{" "}
                    {formatPercent(p.totalReturnPct, true)}
                  </p>
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleDeletePortfolio}
              className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-500/15"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Portfolio
            </Button>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
              <p className="text-[11px] font-medium text-muted-foreground">
                Total Simulated Value
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                {formatTHB(detail.totalValueTHB)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
              <p className="text-[11px] font-medium text-muted-foreground">
                Virtual Cash Available
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-violet-600 dark:text-violet-400">
                {formatTHB(detail.cashBalanceTHB)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
              <p className="text-[11px] font-medium text-muted-foreground">
                Invested Capital
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                {formatTHB(detail.investedCapitalTHB)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
              <p className="text-[11px] font-medium text-muted-foreground">
                Unrealized P&amp;L
              </p>
              <p
                className={cn(
                  "mt-1 text-lg font-bold tabular-nums",
                  detail.unrealizedPnlTHB >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                )}
              >
                {formatSignedTHB(detail.unrealizedPnlTHB)}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
              <p className="text-[11px] font-medium text-muted-foreground">
                Realized P&amp;L
              </p>
              <p
                className={cn(
                  "mt-1 text-lg font-bold tabular-nums",
                  detail.realizedPnlTHB >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                )}
              >
                {formatSignedTHB(detail.realizedPnlTHB)}
              </p>
            </div>
          </div>

          {/* Main Grid: Trade Execution Desk + Performance Chart */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Paper Trading Order Desk */}
            <form
              onSubmit={handleExecute}
              className="rounded-2xl border border-border bg-surface p-5 shadow-xs lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground">
                  Simulated Order Desk
                </h3>
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                  PAPER TRADING
                </span>
              </div>

              {/* Action Tabs */}
              <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-surface-muted p-1">
                {(
                  [
                    { id: "BUY", label: "Buy" },
                    { id: "SELL", label: "Sell" },
                    { id: "DEPOSIT", label: "Deposit" },
                    { id: "WITHDRAWAL", label: "Withdraw" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActionTab(t.id)}
                    className={cn(
                      "rounded-lg py-1.5 text-xs font-semibold transition-colors",
                      actionTab === t.id
                        ? t.id === "BUY"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : t.id === "SELL"
                            ? "bg-red-600 text-white shadow-xs"
                            : "bg-violet-600 text-white shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-3.5">
                {actionTab === "BUY" || actionTab === "SELL" ? (
                  <>
                    <div className="space-y-1">
                      <Label htmlFor="sim-asset" className="text-xs">
                        Asset
                      </Label>
                      <select
                        id="sim-asset"
                        value={selectedAssetId}
                        onChange={(e) => handleAssetChange(e.target.value)}
                        className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground"
                      >
                        {assets.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.symbol} — {a.name} ({formatCurrency(a.currentPrice, a.currency)})
                          </option>
                        ))}
                      </select>
                      {actionTab === "SELL" && (
                        <p className="text-[11px] text-muted-foreground">
                          Owned in this portfolio:{" "}
                          <strong className="tabular-nums text-foreground">
                            {formatQuantity(currentHoldingForSelected?.quantity ?? 0)}{" "}
                            units
                          </strong>
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="sim-qty" className="text-xs">
                          Quantity
                        </Label>
                        <Input
                          id="sim-qty"
                          type="number"
                          step="any"
                          min="0.0001"
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="sim-price" className="text-xs">
                          Price ({selectedAsset?.currency ?? "THB"})
                        </Label>
                        <Input
                          id="sim-price"
                          type="number"
                          step="any"
                          min="0.0001"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="sim-fee" className="text-xs">
                          Fee (THB)
                        </Label>
                        <Input
                          id="sim-fee"
                          type="number"
                          step="0.01"
                          min="0"
                          value={fee}
                          onChange={(e) => setFee(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">FX Rate to THB</Label>
                        <div className="flex h-9 items-center rounded-lg border border-border bg-surface-muted/60 px-3 text-xs font-semibold tabular-nums text-foreground">
                          {fxRate.toFixed(2)}{" "}
                          {selectedAsset?.currency === "USD" ? "(USD/THB)" : "(THB)"}
                        </div>
                      </div>
                    </div>

                    {/* Order Summary Preview */}
                    <div className="rounded-xl border border-border bg-surface-muted/50 p-3 text-xs tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {actionTab === "BUY" ? "Est. Total Cost" : "Est. Net Proceeds"}
                        </span>
                        <span className="font-bold text-foreground">
                          {formatTHB(estimatedTotalTHB)}
                        </span>
                      </div>
                      <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
                        <span>Available Virtual Cash</span>
                        <span>{formatTHB(detail.cashBalanceTHB)}</span>
                      </div>
                    </div>

                    {insufficientCash && (
                      <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:bg-red-500/15 dark:text-red-400">
                        Insufficient virtual cash balance for this order.
                      </p>
                    )}
                    {insufficientQty && (
                      <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:bg-red-500/15 dark:text-red-400">
                        Cannot sell more units than currently owned (
                        {formatQuantity(currentHoldingForSelected?.quantity ?? 0)}).
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <div className="space-y-1">
                      <Label htmlFor="sim-cash-amt" className="text-xs">
                        {actionTab === "DEPOSIT"
                          ? "Deposit Virtual Cash (THB)"
                          : "Withdraw Virtual Cash (THB)"}
                      </Label>
                      <Input
                        id="sim-cash-amt"
                        type="number"
                        min="1"
                        step="100"
                        value={cashAmount}
                        onChange={(e) => setCashAmount(e.target.value)}
                        required
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Current cash balance: {formatTHB(detail.cashBalanceTHB)}
                      </p>
                    </div>
                    {insufficientCash && (
                      <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:bg-red-500/15 dark:text-red-400">
                        Withdrawal exceeds available virtual cash.
                      </p>
                    )}
                  </>
                )}

                <div className="space-y-1">
                  <Label htmlFor="sim-notes" className="text-xs">
                    Notes (Optional)
                  </Label>
                  <Input
                    id="sim-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Trade thesis or rebalance note..."
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting || insufficientCash || insufficientQty}
                  className={cn(
                    "w-full text-white",
                    actionTab === "BUY"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : actionTab === "SELL"
                        ? "bg-red-600 hover:bg-red-700"
                        : "bg-violet-600 hover:bg-violet-700"
                  )}
                >
                  {actionTab === "BUY" && <ArrowDownLeft className="h-4 w-4" />}
                  {actionTab === "SELL" && <ArrowUpRight className="h-4 w-4" />}
                  {(actionTab === "DEPOSIT" || actionTab === "WITHDRAWAL") && (
                    <Wallet className="h-4 w-4" />
                  )}
                  {submitting
                    ? "Executing..."
                    : actionTab === "BUY"
                      ? `Simulate BUY ${selectedAsset?.symbol ?? ""}`
                      : actionTab === "SELL"
                        ? `Simulate SELL ${selectedAsset?.symbol ?? ""}`
                        : actionTab === "DEPOSIT"
                          ? "Add Virtual Cash"
                          : "Withdraw Virtual Cash"}
                </Button>
              </div>
            </form>

            {/* Performance Chart */}
            <div className="lg:col-span-7">
              <PnlPerformanceChart
                snapshots={detail.snapshots}
                timeframe={timeframe}
                onTimeframeChange={handleTimeframe}
                periodPerformance={detail.periodPerformance}
                loading={loadingDetail}
              />
            </div>
          </div>

          {/* Simulated Holdings + Allocation */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <AllocationChart
                slices={detail.allocationByType}
                title="Simulated Allocation"
              />
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs lg:col-span-7">
              <h3 className="text-sm font-semibold text-foreground">
                Simulated Holdings ({detail.holdings.length})
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      <th className="pb-2 pr-2">Asset</th>
                      <th className="px-2 pb-2 text-right">Qty</th>
                      <th className="px-2 pb-2 text-right">Avg Cost</th>
                      <th className="px-2 pb-2 text-right">Value (THB)</th>
                      <th className="pl-2 pb-2 text-right">Unrealized P&amp;L</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border tabular-nums">
                    {detail.holdings.map((h) => {
                      const pos = h.unrealizedPnlTHB >= 0;
                      return (
                        <tr key={h.id}>
                          <td className="py-2.5 pr-2">
                            <Link
                              href={`/markets/${encodeURIComponent(h.symbol)}`}
                              className="font-bold text-foreground hover:text-violet-600"
                            >
                              {h.symbol}
                            </Link>
                            <p className="text-[10px] text-muted-foreground">
                              {ASSET_TYPE_META[h.assetType]?.shortLabel}
                            </p>
                          </td>
                          <td className="px-2 py-2.5 text-right">
                            {formatQuantity(h.quantity)}
                          </td>
                          <td className="px-2 py-2.5 text-right text-muted-foreground">
                            {formatCurrency(h.averageCostNative, h.currency)}
                          </td>
                          <td className="px-2 py-2.5 text-right font-semibold">
                            {formatTHB(h.marketValueTHB)}
                          </td>
                          <td className="pl-2 py-2.5 text-right">
                            <span
                              className={cn(
                                "font-semibold",
                                pos
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-red-600 dark:text-red-400"
                              )}
                            >
                              {formatSignedTHB(h.unrealizedPnlTHB)} (
                              {formatPercent(h.unrealizedReturnPct, true)})
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {detail.holdings.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-muted-foreground"
                        >
                          No holdings in this simulated portfolio yet. Use the Order
                          Desk above to execute your first paper trade.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Recent Simulated Transactions */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-foreground">
              Simulated Trade &amp; Cash History ({detail.recentTransactions.length})
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="pb-2 pr-2">Date</th>
                    <th className="px-2 pb-2">Type</th>
                    <th className="px-2 pb-2">Asset</th>
                    <th className="px-2 pb-2 text-right">Qty</th>
                    <th className="px-2 pb-2 text-right">Price</th>
                    <th className="px-2 pb-2 text-right">Total (THB)</th>
                    <th className="pl-2 pb-2 text-right">Realized P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {detail.recentTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-2 text-muted-foreground">
                        {formatDate(tx.executedAt)}
                      </td>
                      <td className="px-2 py-2.5 font-bold">{tx.type}</td>
                      <td className="px-2 py-2.5">
                        {tx.assetSymbol ?? "Cash (THB)"}
                      </td>
                      <td className="px-2 py-2.5 text-right">
                        {tx.quantity > 0 ? formatQuantity(tx.quantity) : "—"}
                      </td>
                      <td className="px-2 py-2.5 text-right">
                        {tx.price > 0
                          ? formatCurrency(tx.price, tx.assetCurrency ?? "THB")
                          : "—"}
                      </td>
                      <td className="px-2 py-2.5 text-right font-semibold">
                        {formatTHB(tx.totalAmount)}
                      </td>
                      <td className="pl-2 py-2.5 text-right">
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
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <FlaskConical className="mx-auto h-8 w-8 text-violet-500" />
          <p className="mt-3 text-base font-bold text-foreground">
            Create Your First Simulated Portfolio
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Start with virtual THB cash and practice buying and selling stocks,
            ETFs, mutual funds, and gold risk-free.
          </p>
          <div className="mt-4">
            <Button
              size="sm"
              onClick={() => setShowCreateForm(true)}
              className="bg-violet-600 text-white hover:bg-violet-700"
            >
              <Plus className="h-4 w-4" />
              New Simulated Portfolio
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
