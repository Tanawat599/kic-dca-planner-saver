import Decimal from "decimal.js";

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP });

export type DecimalInput = Decimal | string | number;

export function D(value: DecimalInput): Decimal {
  if (value instanceof Decimal) return value;
  return new Decimal(value);
}

export function roundTo(value: DecimalInput, places = 2): number {
  return D(value).toDecimalPlaces(places, Decimal.ROUND_HALF_UP).toNumber();
}

export function toFixedString(value: DecimalInput, places = 4): string {
  return D(value).toDecimalPlaces(places, Decimal.ROUND_HALF_UP).toFixed(places);
}

export interface BuyInput {
  cashBalanceTHB: DecimalInput;
  currentQuantity: DecimalInput;
  currentAverageCostNative: DecimalInput;
  currentCostBasisTHB: DecimalInput;
  quantity: DecimalInput;
  priceNative: DecimalInput;
  exchangeRateToTHB: DecimalInput;
  feeTHB: DecimalInput;
}

export interface BuyResult {
  grossAmountTHB: Decimal;
  totalCostTHB: Decimal;
  newCashBalanceTHB: Decimal;
  newQuantity: Decimal;
  newAverageCostNative: Decimal;
  newCostBasisTHB: Decimal;
}

export function calculateBuyTrade(input: BuyInput): BuyResult {
  const cash = D(input.cashBalanceTHB);
  const currQty = D(input.currentQuantity);
  const currAvgNative = D(input.currentAverageCostNative);
  const currCostTHB = D(input.currentCostBasisTHB);
  const qty = D(input.quantity);
  const price = D(input.priceNative);
  const fx = D(input.exchangeRateToTHB);
  const fee = D(input.feeTHB);

  if (qty.lte(0)) {
    throw new Error("Buy quantity must be greater than zero.");
  }
  if (price.lte(0)) {
    throw new Error("Execution price must be greater than zero.");
  }
  if (fx.lte(0)) {
    throw new Error("Exchange rate must be greater than zero.");
  }
  if (fee.lt(0)) {
    throw new Error("Transaction fee cannot be negative.");
  }

  const grossAmountTHB = qty.mul(price).mul(fx);
  const totalCostTHB = grossAmountTHB.plus(fee);

  if (cash.lt(totalCostTHB)) {
    throw new Error(
      `Insufficient cash balance. Required ฿${totalCostTHB.toFixed(2)}, available ฿${cash.toFixed(2)}.`
    );
  }

  const newCashBalanceTHB = cash.minus(totalCostTHB);
  const newQuantity = currQty.plus(qty);
  const newCostBasisTHB = currCostTHB.plus(totalCostTHB);

  // Weighted average cost in native asset currency (weighted by quantity)
  const existingNativeCost = currQty.mul(currAvgNative);
  const addedNativeCost = qty.mul(price);
  const newAverageCostNative = existingNativeCost
    .plus(addedNativeCost)
    .div(newQuantity);

  return {
    grossAmountTHB,
    totalCostTHB,
    newCashBalanceTHB,
    newQuantity,
    newAverageCostNative,
    newCostBasisTHB,
  };
}

export interface SellInput {
  cashBalanceTHB: DecimalInput;
  currentQuantity: DecimalInput;
  currentAverageCostNative: DecimalInput;
  currentCostBasisTHB: DecimalInput;
  quantity: DecimalInput;
  priceNative: DecimalInput;
  exchangeRateToTHB: DecimalInput;
  feeTHB: DecimalInput;
}

export interface SellResult {
  grossProceedsTHB: Decimal;
  netProceedsTHB: Decimal;
  costBasisSoldTHB: Decimal;
  realizedPnlTHB: Decimal;
  newCashBalanceTHB: Decimal;
  newQuantity: Decimal;
  newAverageCostNative: Decimal;
  newCostBasisTHB: Decimal;
}

export function calculateSellTrade(input: SellInput): SellResult {
  const cash = D(input.cashBalanceTHB);
  const currQty = D(input.currentQuantity);
  const currAvgNative = D(input.currentAverageCostNative);
  const currCostTHB = D(input.currentCostBasisTHB);
  const qty = D(input.quantity);
  const price = D(input.priceNative);
  const fx = D(input.exchangeRateToTHB);
  const fee = D(input.feeTHB);

  if (qty.lte(0)) {
    throw new Error("Sell quantity must be greater than zero.");
  }
  if (price.lte(0)) {
    throw new Error("Execution price must be greater than zero.");
  }
  if (fx.lte(0)) {
    throw new Error("Exchange rate must be greater than zero.");
  }
  if (fee.lt(0)) {
    throw new Error("Transaction fee cannot be negative.");
  }
  if (currQty.lt(qty)) {
    throw new Error(
      `Insufficient asset quantity. Trying to sell ${qty.toString()}, but only holding ${currQty.toString()}.`
    );
  }

  const grossProceedsTHB = qty.mul(price).mul(fx);
  const netProceedsTHB = grossProceedsTHB.minus(fee);

  const isFullSell = currQty.eq(qty);
  const costBasisSoldTHB = isFullSell
    ? currCostTHB
    : currCostTHB.mul(qty).div(currQty);

  const realizedPnlTHB = netProceedsTHB.minus(costBasisSoldTHB);
  const newCashBalanceTHB = cash.plus(netProceedsTHB);
  const newQuantity = isFullSell ? D(0) : currQty.minus(qty);
  const newCostBasisTHB = isFullSell ? D(0) : currCostTHB.minus(costBasisSoldTHB);
  const newAverageCostNative = isFullSell ? D(0) : currAvgNative;

  return {
    grossProceedsTHB,
    netProceedsTHB,
    costBasisSoldTHB,
    realizedPnlTHB,
    newCashBalanceTHB,
    newQuantity,
    newAverageCostNative,
    newCostBasisTHB,
  };
}

export function calculateCashFlow(
  type: "DEPOSIT" | "WITHDRAWAL" | "DIVIDEND",
  cashBalanceTHB: DecimalInput,
  amountTHB: DecimalInput,
  feeTHB: DecimalInput = 0
): { newCashBalanceTHB: Decimal; netAmountTHB: Decimal } {
  const cash = D(cashBalanceTHB);
  const amount = D(amountTHB);
  const fee = D(feeTHB);

  if (amount.lte(0)) {
    throw new Error("Amount must be greater than zero.");
  }
  if (fee.lt(0)) {
    throw new Error("Fee cannot be negative.");
  }

  if (type === "WITHDRAWAL") {
    const totalDeduct = amount.plus(fee);
    if (cash.lt(totalDeduct)) {
      throw new Error(
        `Insufficient cash for withdrawal. Requested ฿${totalDeduct.toFixed(2)}, available ฿${cash.toFixed(2)}.`
      );
    }
    return {
      newCashBalanceTHB: cash.minus(totalDeduct),
      netAmountTHB: amount,
    };
  }

  const netAdded = amount.minus(fee);
  return {
    newCashBalanceTHB: cash.plus(netAdded),
    netAmountTHB: netAdded,
  };
}

export interface HoldingValuationInput {
  quantity: DecimalInput;
  averageCostNative: DecimalInput;
  totalCostBasisTHB: DecimalInput;
  realizedPnlTHB: DecimalInput;
  currentPriceNative: DecimalInput;
  previousCloseNative: DecimalInput;
  fxRateToTHB: DecimalInput;
}

export interface HoldingValuation {
  quantity: number;
  averageCostNative: number;
  currentPriceNative: number;
  totalCostBasisTHB: number;
  marketValueNative: number;
  marketValueTHB: number;
  unrealizedPnlTHB: number;
  unrealizedReturnPct: number;
  realizedPnlTHB: number;
  dailyPnlTHB: number;
  dailyPnlPct: number;
}

export function computeHoldingValuation(
  input: HoldingValuationInput
): HoldingValuation {
  const qty = D(input.quantity);
  const avgNative = D(input.averageCostNative);
  const costTHB = D(input.totalCostBasisTHB);
  const realized = D(input.realizedPnlTHB);
  const currPrice = D(input.currentPriceNative);
  const prevPrice = D(input.previousCloseNative);
  const fx = D(input.fxRateToTHB);

  const marketValueNative = qty.mul(currPrice);
  const marketValueTHB = marketValueNative.mul(fx);
  const prevValueTHB = qty.mul(prevPrice).mul(fx);

  const unrealizedPnlTHB = marketValueTHB.minus(costTHB);
  const unrealizedReturnPct = costTHB.gt(0)
    ? unrealizedPnlTHB.div(costTHB).mul(100)
    : D(0);

  const dailyPnlTHB = marketValueTHB.minus(prevValueTHB);
  const dailyPnlPct = prevValueTHB.gt(0)
    ? dailyPnlTHB.div(prevValueTHB).mul(100)
    : D(0);

  return {
    quantity: roundTo(qty, 6),
    averageCostNative: roundTo(avgNative, 4),
    currentPriceNative: roundTo(currPrice, 4),
    totalCostBasisTHB: roundTo(costTHB, 2),
    marketValueNative: roundTo(marketValueNative, 2),
    marketValueTHB: roundTo(marketValueTHB, 2),
    unrealizedPnlTHB: roundTo(unrealizedPnlTHB, 2),
    unrealizedReturnPct: roundTo(unrealizedReturnPct, 2),
    realizedPnlTHB: roundTo(realized, 2),
    dailyPnlTHB: roundTo(dailyPnlTHB, 2),
    dailyPnlPct: roundTo(dailyPnlPct, 2),
  };
}

export type TimeframeKey = "1W" | "1M" | "6M" | "1Y" | "ALL";

export interface SnapshotPoint {
  date: string; // ISO date YYYY-MM-DD
  totalValue: number;
  investedCapital: number;
  cashBalance: number;
  holdingsValue: number;
  profitLoss: number;
  returnPct: number;
}

export function filterSnapshotsByTimeframe(
  snapshots: SnapshotPoint[],
  timeframe: TimeframeKey
): SnapshotPoint[] {
  if (snapshots.length === 0 || timeframe === "ALL") {
    return snapshots;
  }

  const latest = new Date(snapshots[snapshots.length - 1].date);
  const cutoff = new Date(latest);

  switch (timeframe) {
    case "1W":
      cutoff.setDate(cutoff.getDate() - 7);
      break;
    case "1M":
      cutoff.setMonth(cutoff.getMonth() - 1);
      break;
    case "6M":
      cutoff.setMonth(cutoff.getMonth() - 6);
      break;
    case "1Y":
      cutoff.setFullYear(cutoff.getFullYear() - 1);
      break;
  }

  const filtered = snapshots.filter((s) => new Date(s.date) >= cutoff);
  return filtered.length >= 2 ? filtered : snapshots.slice(-Math.min(snapshots.length, 7));
}

export interface PeriodPerformance {
  timeframe: TimeframeKey;
  startDate: string | null;
  endDate: string | null;
  currentValue: number;
  investedCapital: number;
  profitLossTHB: number;
  returnPct: number;
  periodChangeTHB: number;
  periodChangePct: number;
}

export function computePeriodPerformance(
  snapshots: SnapshotPoint[],
  timeframe: TimeframeKey
): PeriodPerformance {
  const filtered = filterSnapshotsByTimeframe(snapshots, timeframe);
  if (filtered.length === 0) {
    return {
      timeframe,
      startDate: null,
      endDate: null,
      currentValue: 0,
      investedCapital: 0,
      profitLossTHB: 0,
      returnPct: 0,
      periodChangeTHB: 0,
      periodChangePct: 0,
    };
  }

  const first = filtered[0];
  const last = filtered[filtered.length - 1];

  const currentValue = D(last.totalValue);
  const investedCapital = D(last.investedCapital);
  const profitLossTHB = currentValue.minus(investedCapital);
  const returnPct = investedCapital.gt(0)
    ? profitLossTHB.div(investedCapital).mul(100)
    : D(0);

  // Period change adjusts for net capital inflows during the selected window
  const startPnl = D(first.profitLoss);
  const endPnl = D(last.profitLoss);
  const periodChangeTHB = timeframe === "ALL" ? profitLossTHB : endPnl.minus(startPnl);
  const baseValue = D(first.totalValue).gt(0) ? D(first.totalValue) : investedCapital;
  const periodChangePct =
    timeframe === "ALL"
      ? returnPct
      : baseValue.gt(0)
        ? periodChangeTHB.div(baseValue).mul(100)
        : D(0);

  return {
    timeframe,
    startDate: first.date,
    endDate: last.date,
    currentValue: roundTo(currentValue, 2),
    investedCapital: roundTo(investedCapital, 2),
    profitLossTHB: roundTo(profitLossTHB, 2),
    returnPct: roundTo(returnPct, 2),
    periodChangeTHB: roundTo(periodChangeTHB, 2),
    periodChangePct: roundTo(periodChangePct, 2),
  };
}
