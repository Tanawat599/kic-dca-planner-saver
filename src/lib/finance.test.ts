import { describe, expect, it } from "vitest";
import {
  calculateBuyTrade,
  calculateCashFlow,
  calculateSellTrade,
  computeHoldingValuation,
  computePeriodPerformance,
  filterSnapshotsByTimeframe,
  roundTo,
  type SnapshotPoint,
} from "./finance";

describe("Financial Engine (decimal-safe)", () => {
  describe("calculateBuyTrade", () => {
    it("computes THB buy with fee and updates cash and average cost accurately", () => {
      const res = calculateBuyTrade({
        cashBalanceTHB: 100000,
        currentQuantity: 0,
        currentAverageCostNative: 0,
        currentCostBasisTHB: 0,
        quantity: 100,
        priceNative: 34.5,
        exchangeRateToTHB: 1,
        feeTHB: 53.5,
      });

      expect(roundTo(res.grossAmountTHB)).toBe(3450);
      expect(roundTo(res.totalCostTHB)).toBe(3503.5);
      expect(roundTo(res.newCashBalanceTHB)).toBe(96496.5);
      expect(roundTo(res.newQuantity)).toBe(100);
      expect(roundTo(res.newAverageCostNative, 4)).toBe(34.5);
      expect(roundTo(res.newCostBasisTHB)).toBe(3503.5);
    });

    it("computes weighted average cost across multiple USD buys with FX rate", () => {
      // First buy: 10 shares @ $180, FX 35.0, fee ฿100 => cost basis ฿63,100
      const first = calculateBuyTrade({
        cashBalanceTHB: 200000,
        currentQuantity: 0,
        currentAverageCostNative: 0,
        currentCostBasisTHB: 0,
        quantity: 10,
        priceNative: 180,
        exchangeRateToTHB: 35,
        feeTHB: 100,
      });

      // Second buy: 10 shares @ $220, FX 34.0, fee ฿100 => cost basis +฿74,900 = ฿138,000
      const second = calculateBuyTrade({
        cashBalanceTHB: first.newCashBalanceTHB,
        currentQuantity: first.newQuantity,
        currentAverageCostNative: first.newAverageCostNative,
        currentCostBasisTHB: first.newCostBasisTHB,
        quantity: 10,
        priceNative: 220,
        exchangeRateToTHB: 34,
        feeTHB: 100,
      });

      expect(roundTo(second.newQuantity)).toBe(20);
      expect(roundTo(second.newAverageCostNative, 2)).toBe(200);
      expect(roundTo(second.newCostBasisTHB)).toBe(138000);
      expect(roundTo(second.newCashBalanceTHB)).toBe(62000);
    });

    it("rejects buy when cash balance is insufficient", () => {
      expect(() =>
        calculateBuyTrade({
          cashBalanceTHB: 1000,
          currentQuantity: 0,
          currentAverageCostNative: 0,
          currentCostBasisTHB: 0,
          quantity: 10,
          priceNative: 200,
          exchangeRateToTHB: 1,
          feeTHB: 10,
        })
      ).toThrow(/Insufficient cash balance/i);
    });
  });

  describe("calculateSellTrade", () => {
    it("computes partial sell realized P&L and keeps average cost unchanged", () => {
      const res = calculateSellTrade({
        cashBalanceTHB: 50000,
        currentQuantity: 20,
        currentAverageCostNative: 200,
        currentCostBasisTHB: 138000, // ฿6,900 per share
        quantity: 5,
        priceNative: 240,
        exchangeRateToTHB: 35,
        feeTHB: 100,
      });

      // Gross proceeds = 5 * 240 * 35 = 42,000; Net = 41,900
      // Cost basis sold = 138,000 * (5/20) = 34,500
      // Realized P&L = 41,900 - 34,500 = +7,400
      expect(roundTo(res.grossProceedsTHB)).toBe(42000);
      expect(roundTo(res.netProceedsTHB)).toBe(41900);
      expect(roundTo(res.costBasisSoldTHB)).toBe(34500);
      expect(roundTo(res.realizedPnlTHB)).toBe(7400);
      expect(roundTo(res.newQuantity)).toBe(15);
      expect(roundTo(res.newAverageCostNative)).toBe(200);
      expect(roundTo(res.newCostBasisTHB)).toBe(103500);
      expect(roundTo(res.newCashBalanceTHB)).toBe(91900);
    });

    it("zeros out holding on full sell", () => {
      const res = calculateSellTrade({
        cashBalanceTHB: 10000,
        currentQuantity: 10,
        currentAverageCostNative: 50,
        currentCostBasisTHB: 505,
        quantity: 10,
        priceNative: 60,
        exchangeRateToTHB: 1,
        feeTHB: 5,
      });

      expect(roundTo(res.newQuantity)).toBe(0);
      expect(roundTo(res.newAverageCostNative)).toBe(0);
      expect(roundTo(res.newCostBasisTHB)).toBe(0);
      expect(roundTo(res.realizedPnlTHB)).toBe(90);
    });

    it("rejects selling more units than currently held", () => {
      expect(() =>
        calculateSellTrade({
          cashBalanceTHB: 10000,
          currentQuantity: 5,
          currentAverageCostNative: 100,
          currentCostBasisTHB: 500,
          quantity: 6,
          priceNative: 120,
          exchangeRateToTHB: 1,
          feeTHB: 0,
        })
      ).toThrow(/Insufficient asset quantity/i);
    });
  });

  describe("calculateCashFlow", () => {
    it("handles deposit, dividend, and withdrawal validations", () => {
      const dep = calculateCashFlow("DEPOSIT", 1000, 5000);
      expect(roundTo(dep.newCashBalanceTHB)).toBe(6000);

      const div = calculateCashFlow("DIVIDEND", 6000, 250, 25);
      expect(roundTo(div.newCashBalanceTHB)).toBe(6225);

      const wdr = calculateCashFlow("WITHDRAWAL", 6225, 2000);
      expect(roundTo(wdr.newCashBalanceTHB)).toBe(4225);

      expect(() => calculateCashFlow("WITHDRAWAL", 1000, 1500)).toThrow(
        /Insufficient cash/i
      );
    });
  });

  describe("computeHoldingValuation", () => {
    it("calculates market value, unrealized P&L, and daily P&L in THB", () => {
      const val = computeHoldingValuation({
        quantity: 10,
        averageCostNative: 180,
        totalCostBasisTHB: 63000,
        realizedPnlTHB: 2000,
        currentPriceNative: 220,
        previousCloseNative: 215,
        fxRateToTHB: 35,
      });

      expect(val.marketValueNative).toBe(2200);
      expect(val.marketValueTHB).toBe(77000);
      expect(val.unrealizedPnlTHB).toBe(14000);
      expect(val.unrealizedReturnPct).toBe(22.22);
      expect(val.dailyPnlTHB).toBe(1750);
      expect(val.dailyPnlPct).toBe(2.33);
    });
  });

  describe("Snapshots & Timeframes", () => {
    const snapshots: SnapshotPoint[] = [
      {
        date: "2025-12-01",
        totalValue: 100000,
        investedCapital: 100000,
        cashBalance: 20000,
        holdingsValue: 80000,
        profitLoss: 0,
        returnPct: 0,
      },
      {
        date: "2026-06-01",
        totalValue: 165000,
        investedCapital: 150000,
        cashBalance: 15000,
        holdingsValue: 150000,
        profitLoss: 15000,
        returnPct: 10,
      },
      {
        date: "2026-12-10",
        totalValue: 230000,
        investedCapital: 200000,
        cashBalance: 10000,
        holdingsValue: 220000,
        profitLoss: 30000,
        returnPct: 15,
      },
      {
        date: "2026-12-17",
        totalValue: 242000,
        investedCapital: 200000,
        cashBalance: 10000,
        holdingsValue: 232000,
        profitLoss: 42000,
        returnPct: 21,
      },
    ];

    it("filters snapshots cleanly for 1W and ALL", () => {
      expect(filterSnapshotsByTimeframe(snapshots, "ALL")).toHaveLength(4);
      expect(filterSnapshotsByTimeframe(snapshots, "1W")).toHaveLength(2);
    });

    it("computes period performance accurately", () => {
      const perfAll = computePeriodPerformance(snapshots, "ALL");
      expect(perfAll.currentValue).toBe(242000);
      expect(perfAll.investedCapital).toBe(200000);
      expect(perfAll.profitLossTHB).toBe(42000);
      expect(perfAll.returnPct).toBe(21);

      const perf1W = computePeriodPerformance(snapshots, "1W");
      expect(perf1W.periodChangeTHB).toBe(12000);
    });
  });
});
