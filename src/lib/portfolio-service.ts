import {
  AssetType,
  PortfolioType,
  Prisma,
  TransactionType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  calculateBuyTrade,
  calculateCashFlow,
  calculateSellTrade,
  computeHoldingValuation,
  computePeriodPerformance,
  D,
  filterSnapshotsByTimeframe,
  roundTo,
  toFixedString,
  type SnapshotPoint,
  type TimeframeKey,
} from "@/lib/finance";
import { ASSET_TYPE_META } from "@/lib/format";
import type {
  AllocationSliceDTO,
  AssetDetailDTO,
  AssetDTO,
  AssetTypeValue,
  FavoriteDTO,
  HoldingDTO,
  PortfolioDetailDTO,
  PortfolioSummaryDTO,
  PriceSourceValue,
  TimeframeValue,
  TransactionDTO,
} from "@/types/portfolio";

export const DEMO_USER_EMAIL = "demo@kic.ku.ac.th";

export async function getDemoUser() {
  const existing = await prisma.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
  });
  if (existing) return existing;

  try {
    return await prisma.user.create({
      data: {
        email: DEMO_USER_EMAIL,
        name: "KIC Demo Investor",
        baseCurrency: "THB",
      },
    });
  } catch {
    // Handle concurrent first-request creation race safely
    const fallback = await prisma.user.findUnique({
      where: { email: DEMO_USER_EMAIL },
    });
    if (fallback) return fallback;
    throw new Error("Failed to initialize demo user.");
  }
}

function downsampleSnapshots<T>(items: T[], maxPoints = 140): T[] {
  if (items.length <= maxPoints) return items;
  const result: T[] = [items[0]];
  const step = (items.length - 1) / (maxPoints - 1);
  for (let i = 1; i < maxPoints - 1; i++) {
    result.push(items[Math.round(i * step)]);
  }
  result.push(items[items.length - 1]);
  return result;
}

export async function getUsdThbRate(): Promise<number> {
  const fx = await prisma.asset.findUnique({
    where: { symbol: "USDTHB" },
    select: { currentPrice: true },
  });
  return fx ? Number(fx.currentPrice) : 34.5;
}

function fxForCurrency(currency: string, usdThbRate: number): number {
  if (currency === "THB") return 1;
  if (currency === "USD") return usdThbRate;
  return 1;
}

function computeNetInvestedCapital(
  transactions: Array<{ type: TransactionType; totalAmount: Prisma.Decimal }>
): number {
  let net = D(0);
  for (const tx of transactions) {
    if (tx.type === TransactionType.DEPOSIT) {
      net = net.plus(D(tx.totalAmount.toString()));
    } else if (tx.type === TransactionType.WITHDRAWAL) {
      net = net.minus(D(tx.totalAmount.toString()));
    }
  }
  return roundTo(net, 2);
}

export async function listPortfoliosWithSummary(options?: {
  type?: PortfolioType;
}): Promise<PortfolioSummaryDTO[]> {
  const user = await getDemoUser();
  const usdThbRate = await getUsdThbRate();

  const portfolios = await prisma.portfolio.findMany({
    where: {
      userId: user.id,
      ...(options?.type ? { type: options.type } : {}),
    },
    include: {
      holdings: {
        where: { quantity: { gt: 0 } },
        include: { asset: true },
      },
      transactions: {
        select: { type: true, totalAmount: true, realizedPnl: true },
      },
    },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  return portfolios.map((p) => {
    const cashBalance = D(p.cashBalance.toString());
    let holdingsValue = D(0);
    let unrealizedPnl = D(0);
    let dailyPnl = D(0);
    let prevHoldingsValue = D(0);

    for (const h of p.holdings) {
      const fx = fxForCurrency(h.asset.currency, usdThbRate);
      const val = computeHoldingValuation({
        quantity: h.quantity.toString(),
        averageCostNative: h.averageCost.toString(),
        totalCostBasisTHB: h.totalCostBasis.toString(),
        realizedPnlTHB: h.realizedPnl.toString(),
        currentPriceNative: h.asset.currentPrice.toString(),
        previousCloseNative: h.asset.previousClose.toString(),
        fxRateToTHB: fx,
      });

      holdingsValue = holdingsValue.plus(val.marketValueTHB);
      unrealizedPnl = unrealizedPnl.plus(val.unrealizedPnlTHB);
      dailyPnl = dailyPnl.plus(val.dailyPnlTHB);
      prevHoldingsValue = prevHoldingsValue.plus(
        D(val.marketValueTHB).minus(val.dailyPnlTHB)
      );
    }

    let realizedPnl = D(0);
    for (const tx of p.transactions) {
      if (tx.realizedPnl) {
        realizedPnl = realizedPnl.plus(D(tx.realizedPnl.toString()));
      }
    }

    const totalValue = holdingsValue.plus(cashBalance);
    const investedCapital = D(
      computeNetInvestedCapital(p.transactions) || Number(p.initialCash)
    );
    const totalProfitLoss = totalValue.minus(investedCapital);
    const totalReturnPct = investedCapital.gt(0)
      ? totalProfitLoss.div(investedCapital).mul(100)
      : D(0);
    const prevTotalValue = prevHoldingsValue.plus(cashBalance);
    const dailyPnlPct = prevTotalValue.gt(0)
      ? dailyPnl.div(prevTotalValue).mul(100)
      : D(0);

    return {
      id: p.id,
      name: p.name,
      description: p.description,
      type: p.type,
      baseCurrency: p.baseCurrency,
      isDefault: p.isDefault,
      cashBalanceTHB: roundTo(cashBalance, 2),
      holdingsValueTHB: roundTo(holdingsValue, 2),
      totalValueTHB: roundTo(totalValue, 2),
      investedCapitalTHB: roundTo(investedCapital, 2),
      totalProfitLossTHB: roundTo(totalProfitLoss, 2),
      totalReturnPct: roundTo(totalReturnPct, 2),
      unrealizedPnlTHB: roundTo(unrealizedPnl, 2),
      realizedPnlTHB: roundTo(realizedPnl, 2),
      dailyPnlTHB: roundTo(dailyPnl, 2),
      dailyPnlPct: roundTo(dailyPnlPct, 2),
      holdingsCount: p.holdings.length,
      updatedAt: p.updatedAt.toISOString(),
    };
  });
}

export async function getPortfolioDetail(
  portfolioId?: string,
  timeframe: TimeframeValue = "ALL"
): Promise<PortfolioDetailDTO | null> {
  const user = await getDemoUser();
  const usdThbRate = await getUsdThbRate();

  const favoriteRows = await prisma.favorite.findMany({
    where: { userId: user.id },
    select: { assetId: true },
  });
  const favoriteSet = new Set(favoriteRows.map((f) => f.assetId));

  const portfolio = portfolioId
    ? await prisma.portfolio.findFirst({
        where: { id: portfolioId, userId: user.id },
        include: {
          holdings: {
            where: { quantity: { gt: 0 } },
            include: { asset: true },
          },
          transactions: {
            include: { asset: true },
            orderBy: { executedAt: "desc" },
          },
          snapshots: {
            orderBy: { date: "asc" },
          },
        },
      })
    : await prisma.portfolio.findFirst({
        where: { userId: user.id },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
        include: {
          holdings: {
            where: { quantity: { gt: 0 } },
            include: { asset: true },
          },
          transactions: {
            include: { asset: true },
            orderBy: { executedAt: "desc" },
          },
          snapshots: {
            orderBy: { date: "asc" },
          },
        },
      });

  if (!portfolio) return null;

  const cashBalance = D(portfolio.cashBalance.toString());
  let holdingsValue = D(0);
  let unrealizedPnl = D(0);
  let dailyPnl = D(0);
  let prevHoldingsValue = D(0);

  const rawHoldings = portfolio.holdings.map((h) => {
    const fx = fxForCurrency(h.asset.currency, usdThbRate);
    const val = computeHoldingValuation({
      quantity: h.quantity.toString(),
      averageCostNative: h.averageCost.toString(),
      totalCostBasisTHB: h.totalCostBasis.toString(),
      realizedPnlTHB: h.realizedPnl.toString(),
      currentPriceNative: h.asset.currentPrice.toString(),
      previousCloseNative: h.asset.previousClose.toString(),
      fxRateToTHB: fx,
    });

    holdingsValue = holdingsValue.plus(val.marketValueTHB);
    unrealizedPnl = unrealizedPnl.plus(val.unrealizedPnlTHB);
    dailyPnl = dailyPnl.plus(val.dailyPnlTHB);
    prevHoldingsValue = prevHoldingsValue.plus(
      D(val.marketValueTHB).minus(val.dailyPnlTHB)
    );

    return { h, val };
  });

  const totalValue = holdingsValue.plus(cashBalance);
  const investedCapital = D(
    computeNetInvestedCapital(portfolio.transactions) ||
      Number(portfolio.initialCash)
  );
  const totalProfitLoss = totalValue.minus(investedCapital);
  const totalReturnPct = investedCapital.gt(0)
    ? totalProfitLoss.div(investedCapital).mul(100)
    : D(0);

  let realizedPnl = D(0);
  for (const tx of portfolio.transactions) {
    if (tx.realizedPnl) {
      realizedPnl = realizedPnl.plus(D(tx.realizedPnl.toString()));
    }
  }

  const prevTotalValue = prevHoldingsValue.plus(cashBalance);
  const dailyPnlPct = prevTotalValue.gt(0)
    ? dailyPnl.div(prevTotalValue).mul(100)
    : D(0);

  const holdings: HoldingDTO[] = rawHoldings
    .map(({ h, val }) => ({
      id: h.id,
      portfolioId: portfolio.id,
      portfolioName: portfolio.name,
      portfolioType: portfolio.type,
      assetId: h.assetId,
      symbol: h.asset.symbol,
      name: h.asset.name,
      assetType: h.asset.assetType as AssetTypeValue,
      exchange: h.asset.exchange,
      currency: h.asset.currency,
      priceSource: h.asset.priceSource as PriceSourceValue,
      quantity: val.quantity,
      averageCostNative: val.averageCostNative,
      currentPriceNative: val.currentPriceNative,
      totalCostBasisTHB: val.totalCostBasisTHB,
      marketValueNative: val.marketValueNative,
      marketValueTHB: val.marketValueTHB,
      unrealizedPnlTHB: val.unrealizedPnlTHB,
      unrealizedReturnPct: val.unrealizedReturnPct,
      realizedPnlTHB: val.realizedPnlTHB,
      dailyPnlTHB: val.dailyPnlTHB,
      dailyPnlPct: val.dailyPnlPct,
      weightPct: totalValue.gt(0)
        ? roundTo(D(val.marketValueTHB).div(totalValue).mul(100), 2)
        : 0,
      isFavorite: favoriteSet.has(h.assetId),
    }))
    .sort((a, b) => b.marketValueTHB - a.marketValueTHB);

  // Asset Allocation by AssetType + Cash
  const typeTotals = new Map<string, number>();
  for (const h of holdings) {
    typeTotals.set(
      h.assetType,
      (typeTotals.get(h.assetType) ?? 0) + h.marketValueTHB
    );
  }
  const allocationByType: AllocationSliceDTO[] = Array.from(
    typeTotals.entries()
  ).map(([key, valueTHB]) => {
    const meta = ASSET_TYPE_META[key as AssetTypeValue];
    return {
      key,
      label: meta?.label ?? key,
      valueTHB: roundTo(valueTHB, 2),
      weightPct: totalValue.gt(0)
        ? roundTo(D(valueTHB).div(totalValue).mul(100), 2)
        : 0,
      color: meta?.color ?? "#64748B",
    };
  });

  if (cashBalance.gt(0)) {
    allocationByType.push({
      key: "CASH",
      label: "Cash (THB)",
      valueTHB: roundTo(cashBalance, 2),
      weightPct: totalValue.gt(0)
        ? roundTo(cashBalance.div(totalValue).mul(100), 2)
        : 0,
      color: "#94A3B8",
    });
  }
  allocationByType.sort((a, b) => b.valueTHB - a.valueTHB);

  // Build snapshot list & ensure latest point reflects current live valuation
  const allSnapshots: SnapshotPoint[] = portfolio.snapshots.map((s) => ({
    date: s.date.toISOString().slice(0, 10),
    totalValue: roundTo(s.totalValue.toString(), 2),
    investedCapital: roundTo(s.investedCapital.toString(), 2),
    cashBalance: roundTo(s.cashBalance.toString(), 2),
    holdingsValue: roundTo(s.holdingsValue.toString(), 2),
    profitLoss: roundTo(s.profitLoss.toString(), 2),
    returnPct: roundTo(s.returnPct.toString(), 2),
  }));

  const todayIso = new Date().toISOString().slice(0, 10);
  const livePoint: SnapshotPoint = {
    date: todayIso,
    totalValue: roundTo(totalValue, 2),
    investedCapital: roundTo(investedCapital, 2),
    cashBalance: roundTo(cashBalance, 2),
    holdingsValue: roundTo(holdingsValue, 2),
    profitLoss: roundTo(totalProfitLoss, 2),
    returnPct: roundTo(totalReturnPct, 2),
  };

  if (
    allSnapshots.length > 0 &&
    allSnapshots[allSnapshots.length - 1].date === todayIso
  ) {
    allSnapshots[allSnapshots.length - 1] = livePoint;
  } else {
    allSnapshots.push(livePoint);
  }

  const filteredSnapshots = downsampleSnapshots(
    filterSnapshotsByTimeframe(allSnapshots, timeframe as TimeframeKey),
    140
  );
  const periodPerformance = computePeriodPerformance(
    allSnapshots,
    timeframe as TimeframeKey
  );

  const recentTransactions: TransactionDTO[] = portfolio.transactions
    .slice(0, 25)
    .map((tx) => ({
      id: tx.id,
      portfolioId: portfolio.id,
      portfolioName: portfolio.name,
      portfolioType: portfolio.type,
      assetId: tx.assetId,
      assetSymbol: tx.asset?.symbol ?? null,
      assetName: tx.asset?.name ?? null,
      assetCurrency: tx.asset?.currency ?? "THB",
      type: tx.type,
      quantity: roundTo(tx.quantity.toString(), 6),
      price: roundTo(tx.price.toString(), 4),
      exchangeRate: roundTo(tx.exchangeRate.toString(), 4),
      fee: roundTo(tx.fee.toString(), 2),
      totalAmount: roundTo(tx.totalAmount.toString(), 2),
      realizedPnl: tx.realizedPnl ? roundTo(tx.realizedPnl.toString(), 2) : null,
      notes: tx.notes,
      executedAt: tx.executedAt.toISOString(),
    }));

  return {
    id: portfolio.id,
    name: portfolio.name,
    description: portfolio.description,
    type: portfolio.type,
    baseCurrency: portfolio.baseCurrency,
    isDefault: portfolio.isDefault,
    cashBalanceTHB: roundTo(cashBalance, 2),
    holdingsValueTHB: roundTo(holdingsValue, 2),
    totalValueTHB: roundTo(totalValue, 2),
    investedCapitalTHB: roundTo(investedCapital, 2),
    totalProfitLossTHB: roundTo(totalProfitLoss, 2),
    totalReturnPct: roundTo(totalReturnPct, 2),
    unrealizedPnlTHB: roundTo(unrealizedPnl, 2),
    realizedPnlTHB: roundTo(realizedPnl, 2),
    dailyPnlTHB: roundTo(dailyPnl, 2),
    dailyPnlPct: roundTo(dailyPnlPct, 2),
    holdingsCount: holdings.length,
    updatedAt: portfolio.updatedAt.toISOString(),
    usdThbRate,
    holdings,
    allocationByType,
    snapshots: filteredSnapshots,
    periodPerformance,
    recentTransactions,
  };
}

export async function listAssetsWithUserContext(options?: {
  search?: string;
  assetType?: AssetType | "ALL";
}): Promise<{ assets: AssetDTO[]; usdThbRate: number }> {
  const user = await getDemoUser();
  const usdThbRate = await getUsdThbRate();

  const [assets, favorites, holdings] = await Promise.all([
    prisma.asset.findMany({
      where: {
        ...(options?.assetType && options.assetType !== "ALL"
          ? { assetType: options.assetType }
          : {}),
        ...(options?.search?.trim()
          ? {
              OR: [
                {
                  symbol: {
                    contains: options.search.trim(),
                    mode: "insensitive",
                  },
                },
                {
                  name: {
                    contains: options.search.trim(),
                    mode: "insensitive",
                  },
                },
                {
                  sector: {
                    contains: options.search.trim(),
                    mode: "insensitive",
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: [{ assetType: "asc" }, { symbol: "asc" }],
    }),
    prisma.favorite.findMany({
      where: { userId: user.id },
      select: { assetId: true },
    }),
    prisma.holding.findMany({
      where: {
        quantity: { gt: 0 },
        portfolio: { userId: user.id },
      },
      include: { asset: true },
    }),
  ]);

  const favoriteSet = new Set(favorites.map((f) => f.assetId));

  // Aggregate user holdings by assetId across portfolios
  const holdingAggMap = new Map<
    string,
    {
      totalQty: number;
      weightedNativeSum: number;
      totalCostBasisTHB: number;
      portfolioCount: number;
    }
  >();

  for (const h of holdings) {
    const qty = Number(h.quantity);
    const avgNative = Number(h.averageCost);
    const costTHB = Number(h.totalCostBasis);
    const existing = holdingAggMap.get(h.assetId) ?? {
      totalQty: 0,
      weightedNativeSum: 0,
      totalCostBasisTHB: 0,
      portfolioCount: 0,
    };
    existing.totalQty += qty;
    existing.weightedNativeSum += qty * avgNative;
    existing.totalCostBasisTHB += costTHB;
    existing.portfolioCount += 1;
    holdingAggMap.set(h.assetId, existing);
  }

  const assetDTOs: AssetDTO[] = assets.map((a) => {
    const agg = holdingAggMap.get(a.id);
    const currPrice = Number(a.currentPrice);
    const fx = fxForCurrency(a.currency, usdThbRate);

    let userHoldingSummary: AssetDTO["userHoldingSummary"] = null;
    if (agg && agg.totalQty > 0) {
      const marketValueTHB = roundTo(D(agg.totalQty).mul(currPrice).mul(fx), 2);
      const unrealizedPnlTHB = roundTo(
        D(marketValueTHB).minus(agg.totalCostBasisTHB),
        2
      );
      const unrealizedReturnPct =
        agg.totalCostBasisTHB > 0
          ? roundTo(
              D(unrealizedPnlTHB).div(agg.totalCostBasisTHB).mul(100),
              2
            )
          : 0;
      userHoldingSummary = {
        totalQuantity: roundTo(agg.totalQty, 6),
        weightedAverageCostNative: roundTo(
          agg.weightedNativeSum / agg.totalQty,
          4
        ),
        totalCostBasisTHB: roundTo(agg.totalCostBasisTHB, 2),
        marketValueTHB,
        unrealizedPnlTHB,
        unrealizedReturnPct,
        portfolioCount: agg.portfolioCount,
      };
    }

    return {
      id: a.id,
      symbol: a.symbol,
      providerSymbol: a.providerSymbol,
      name: a.name,
      assetType: a.assetType as AssetTypeValue,
      exchange: a.exchange,
      currency: a.currency,
      sector: a.sector,
      description: a.description,
      isDemoSeeded: a.isDemoSeeded,
      currentPrice: roundTo(a.currentPrice.toString(), 4),
      previousClose: roundTo(a.previousClose.toString(), 4),
      dailyChange: roundTo(a.dailyChange.toString(), 4),
      dailyChangePct: roundTo(a.dailyChangePct.toString(), 2),
      priceSource: a.priceSource as PriceSourceValue,
      lastPriceAt: a.lastPriceAt.toISOString(),
      isFavorite: favoriteSet.has(a.id),
      userHoldingSummary,
    };
  });

  return { assets: assetDTOs, usdThbRate };
}

export async function getAssetDetail(
  symbol: string,
  timeframe: TimeframeValue = "1Y"
): Promise<AssetDetailDTO | null> {
  const user = await getDemoUser();
  const usdThbRate = await getUsdThbRate();

  const decodedSymbol = decodeURIComponent(symbol).toUpperCase();
  const asset = await prisma.asset.findFirst({
    where: {
      symbol: { equals: decodedSymbol, mode: "insensitive" },
    },
    include: {
      marketPrices: {
        orderBy: { date: "asc" },
      },
    },
  });

  if (!asset) return null;

  const [favorite, holdings, transactions] = await Promise.all([
    prisma.favorite.findUnique({
      where: { userId_assetId: { userId: user.id, assetId: asset.id } },
    }),
    prisma.holding.findMany({
      where: {
        assetId: asset.id,
        quantity: { gt: 0 },
        portfolio: { userId: user.id },
      },
      include: { portfolio: true },
    }),
    prisma.transaction.findMany({
      where: {
        assetId: asset.id,
        portfolio: { userId: user.id },
      },
      include: { portfolio: true },
      orderBy: { executedAt: "desc" },
    }),
  ]);

  const fx = fxForCurrency(asset.currency, usdThbRate);
  const holdingDTOs: HoldingDTO[] = holdings.map((h) => {
    const val = computeHoldingValuation({
      quantity: h.quantity.toString(),
      averageCostNative: h.averageCost.toString(),
      totalCostBasisTHB: h.totalCostBasis.toString(),
      realizedPnlTHB: h.realizedPnl.toString(),
      currentPriceNative: asset.currentPrice.toString(),
      previousCloseNative: asset.previousClose.toString(),
      fxRateToTHB: fx,
    });
    return {
      id: h.id,
      portfolioId: h.portfolioId,
      portfolioName: h.portfolio.name,
      portfolioType: h.portfolio.type,
      assetId: asset.id,
      symbol: asset.symbol,
      name: asset.name,
      assetType: asset.assetType as AssetTypeValue,
      exchange: asset.exchange,
      currency: asset.currency,
      priceSource: asset.priceSource as PriceSourceValue,
      quantity: val.quantity,
      averageCostNative: val.averageCostNative,
      currentPriceNative: val.currentPriceNative,
      totalCostBasisTHB: val.totalCostBasisTHB,
      marketValueNative: val.marketValueNative,
      marketValueTHB: val.marketValueTHB,
      unrealizedPnlTHB: val.unrealizedPnlTHB,
      unrealizedReturnPct: val.unrealizedReturnPct,
      realizedPnlTHB: val.realizedPnlTHB,
      dailyPnlTHB: val.dailyPnlTHB,
      dailyPnlPct: val.dailyPnlPct,
      weightPct: 0,
      isFavorite: Boolean(favorite),
    };
  });

  // Filter historical prices by timeframe
  let historyPoints = asset.marketPrices.map((p) => ({
    date: p.date.toISOString().slice(0, 10),
    open: p.open ? roundTo(p.open.toString(), 4) : null,
    high: p.high ? roundTo(p.high.toString(), 4) : null,
    low: p.low ? roundTo(p.low.toString(), 4) : null,
    close: roundTo(p.close.toString(), 4),
    volume: p.volume ? roundTo(p.volume.toString(), 0) : null,
    source: p.source as PriceSourceValue,
  }));

  if (timeframe !== "ALL" && historyPoints.length > 0) {
    const latest = new Date(historyPoints[historyPoints.length - 1].date);
    const cutoff = new Date(latest);
    if (timeframe === "1W") cutoff.setDate(cutoff.getDate() - 7);
    if (timeframe === "1M") cutoff.setMonth(cutoff.getMonth() - 1);
    if (timeframe === "6M") cutoff.setMonth(cutoff.getMonth() - 6);
    if (timeframe === "1Y") cutoff.setFullYear(cutoff.getFullYear() - 1);
    const filtered = historyPoints.filter((pt) => new Date(pt.date) >= cutoff);
    if (filtered.length >= 2) historyPoints = filtered;
  }

  const txDTOs: TransactionDTO[] = transactions.map((tx) => ({
    id: tx.id,
    portfolioId: tx.portfolioId,
    portfolioName: tx.portfolio.name,
    portfolioType: tx.portfolio.type,
    assetId: asset.id,
    assetSymbol: asset.symbol,
    assetName: asset.name,
    assetCurrency: asset.currency,
    type: tx.type,
    quantity: roundTo(tx.quantity.toString(), 6),
    price: roundTo(tx.price.toString(), 4),
    exchangeRate: roundTo(tx.exchangeRate.toString(), 4),
    fee: roundTo(tx.fee.toString(), 2),
    totalAmount: roundTo(tx.totalAmount.toString(), 2),
    realizedPnl: tx.realizedPnl ? roundTo(tx.realizedPnl.toString(), 2) : null,
    notes: tx.notes,
    executedAt: tx.executedAt.toISOString(),
  }));

  return {
    asset: {
      id: asset.id,
      symbol: asset.symbol,
      providerSymbol: asset.providerSymbol,
      name: asset.name,
      assetType: asset.assetType as AssetTypeValue,
      exchange: asset.exchange,
      currency: asset.currency,
      sector: asset.sector,
      description: asset.description,
      isDemoSeeded: asset.isDemoSeeded,
      currentPrice: roundTo(asset.currentPrice.toString(), 4),
      previousClose: roundTo(asset.previousClose.toString(), 4),
      dailyChange: roundTo(asset.dailyChange.toString(), 4),
      dailyChangePct: roundTo(asset.dailyChangePct.toString(), 2),
      priceSource: asset.priceSource as PriceSourceValue,
      lastPriceAt: asset.lastPriceAt.toISOString(),
      isFavorite: Boolean(favorite),
    },
    usdThbRate,
    history: historyPoints,
    holdings: holdingDTOs,
    transactions: txDTOs,
  };
}

export async function listFavorites(): Promise<FavoriteDTO[]> {
  const user = await getDemoUser();
  const { assets } = await listAssetsWithUserContext();
  const assetById = new Map(assets.map((a) => [a.id, a]));

  const favorites = await prisma.favorite.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return favorites
    .map((f) => {
      const asset = assetById.get(f.assetId);
      if (!asset) return null;
      return {
        id: f.id,
        assetId: f.assetId,
        notes: f.notes,
        createdAt: f.createdAt.toISOString(),
        asset,
      };
    })
    .filter((item): item is FavoriteDTO => item !== null);
}

export interface ExecuteTxInput {
  portfolioId: string;
  type: TransactionType;
  assetId?: string | null;
  quantity?: number;
  price?: number;
  amountTHB?: number;
  exchangeRate?: number;
  fee?: number;
  notes?: string;
  executedAt?: Date;
}

export async function executePortfolioTransaction(input: ExecuteTxInput) {
  const user = await getDemoUser();
  const usdThbRate = await getUsdThbRate();

  return prisma.$transaction(async (tx) => {
    const portfolio = await tx.portfolio.findFirst({
      where: { id: input.portfolioId, userId: user.id },
    });
    if (!portfolio) {
      throw new Error("Portfolio not found.");
    }

    const executedAt = input.executedAt ?? new Date();
    const fee = input.fee ?? 0;

    let createdTx;
    let newCashBalance = D(portfolio.cashBalance.toString());

    if (
      input.type === TransactionType.DEPOSIT ||
      input.type === TransactionType.WITHDRAWAL ||
      input.type === TransactionType.DIVIDEND
    ) {
      const amount = input.amountTHB ?? 0;
      const flow = calculateCashFlow(input.type, newCashBalance, amount, fee);
      newCashBalance = flow.newCashBalanceTHB;

      createdTx = await tx.transaction.create({
        data: {
          portfolioId: portfolio.id,
          assetId: input.assetId ?? null,
          type: input.type,
          quantity: "0.000000",
          price: "0.000000",
          exchangeRate: "1.000000",
          fee: toFixedString(fee, 4),
          totalAmount: toFixedString(amount, 4),
          realizedPnl:
            input.type === TransactionType.DIVIDEND
              ? toFixedString(flow.netAmountTHB, 4)
              : null,
          notes: input.notes || null,
          executedAt,
        },
        include: { asset: true },
      });
    } else if (
      input.type === TransactionType.BUY ||
      input.type === TransactionType.SELL
    ) {
      if (!input.assetId) {
        throw new Error("Asset is required for BUY/SELL transactions.");
      }
      const asset = await tx.asset.findUnique({ where: { id: input.assetId } });
      if (!asset) {
        throw new Error("Selected asset not found.");
      }

      const fx =
        input.exchangeRate ?? fxForCurrency(asset.currency, usdThbRate);
      const qty = input.quantity ?? 0;
      const price = input.price ?? Number(asset.currentPrice);

      const existingHolding = await tx.holding.findUnique({
        where: {
          portfolioId_assetId: {
            portfolioId: portfolio.id,
            assetId: asset.id,
          },
        },
      });

      if (input.type === TransactionType.BUY) {
        const res = calculateBuyTrade({
          cashBalanceTHB: newCashBalance,
          currentQuantity: existingHolding?.quantity.toString() ?? 0,
          currentAverageCostNative: existingHolding?.averageCost.toString() ?? 0,
          currentCostBasisTHB: existingHolding?.totalCostBasis.toString() ?? 0,
          quantity: qty,
          priceNative: price,
          exchangeRateToTHB: fx,
          feeTHB: fee,
        });

        newCashBalance = res.newCashBalanceTHB;

        await tx.holding.upsert({
          where: {
            portfolioId_assetId: {
              portfolioId: portfolio.id,
              assetId: asset.id,
            },
          },
          update: {
            quantity: toFixedString(res.newQuantity, 6),
            averageCost: toFixedString(res.newAverageCostNative, 6),
            totalCostBasis: toFixedString(res.newCostBasisTHB, 4),
          },
          create: {
            portfolioId: portfolio.id,
            assetId: asset.id,
            quantity: toFixedString(res.newQuantity, 6),
            averageCost: toFixedString(res.newAverageCostNative, 6),
            totalCostBasis: toFixedString(res.newCostBasisTHB, 4),
            realizedPnl: "0.0000",
          },
        });

        createdTx = await tx.transaction.create({
          data: {
            portfolioId: portfolio.id,
            assetId: asset.id,
            type: TransactionType.BUY,
            quantity: toFixedString(qty, 6),
            price: toFixedString(price, 6),
            exchangeRate: toFixedString(fx, 6),
            fee: toFixedString(fee, 4),
            totalAmount: toFixedString(res.totalCostTHB, 4),
            realizedPnl: null,
            notes: input.notes || null,
            executedAt,
          },
          include: { asset: true },
        });
      } else {
        // SELL
        if (!existingHolding || D(existingHolding.quantity.toString()).lte(0)) {
          throw new Error(`You do not own any units of ${asset.symbol} in this portfolio.`);
        }

        const res = calculateSellTrade({
          cashBalanceTHB: newCashBalance,
          currentQuantity: existingHolding.quantity.toString(),
          currentAverageCostNative: existingHolding.averageCost.toString(),
          currentCostBasisTHB: existingHolding.totalCostBasis.toString(),
          quantity: qty,
          priceNative: price,
          exchangeRateToTHB: fx,
          feeTHB: fee,
        });

        newCashBalance = res.newCashBalanceTHB;
        const newRealized = D(existingHolding.realizedPnl.toString()).plus(
          res.realizedPnlTHB
        );

        await tx.holding.update({
          where: { id: existingHolding.id },
          data: {
            quantity: toFixedString(res.newQuantity, 6),
            averageCost: toFixedString(res.newAverageCostNative, 6),
            totalCostBasis: toFixedString(res.newCostBasisTHB, 4),
            realizedPnl: toFixedString(newRealized, 4),
          },
        });

        createdTx = await tx.transaction.create({
          data: {
            portfolioId: portfolio.id,
            assetId: asset.id,
            type: TransactionType.SELL,
            quantity: toFixedString(qty, 6),
            price: toFixedString(price, 6),
            exchangeRate: toFixedString(fx, 6),
            fee: toFixedString(fee, 4),
            totalAmount: toFixedString(res.netProceedsTHB, 4),
            realizedPnl: toFixedString(res.realizedPnlTHB, 4),
            notes: input.notes || null,
            executedAt,
          },
          include: { asset: true },
        });
      }
    }

    // Update portfolio cash balance
    await tx.portfolio.update({
      where: { id: portfolio.id },
      data: { cashBalance: toFixedString(newCashBalance, 4) },
    });

    // Recompute and upsert today's snapshot
    const [allHoldings, allTxs] = await Promise.all([
      tx.holding.findMany({
        where: { portfolioId: portfolio.id, quantity: { gt: 0 } },
        include: { asset: true },
      }),
      tx.transaction.findMany({
        where: { portfolioId: portfolio.id },
        select: { type: true, totalAmount: true },
      }),
    ]);

    let holdingsVal = D(0);
    for (const h of allHoldings) {
      const fx = fxForCurrency(h.asset.currency, usdThbRate);
      holdingsVal = holdingsVal.plus(
        D(h.quantity.toString()).mul(h.asset.currentPrice.toString()).mul(fx)
      );
    }

    const totalVal = holdingsVal.plus(newCashBalance);
    const investedCap = D(
      computeNetInvestedCapital(allTxs) || Number(portfolio.initialCash)
    );
    const pnl = totalVal.minus(investedCap);
    const retPct = investedCap.gt(0) ? pnl.div(investedCap).mul(100) : D(0);

    const todayUtc = new Date();
    todayUtc.setUTCHours(0, 0, 0, 0);

    await tx.portfolioSnapshot.upsert({
      where: {
        portfolioId_date: {
          portfolioId: portfolio.id,
          date: todayUtc,
        },
      },
      update: {
        totalValue: toFixedString(totalVal, 4),
        investedCapital: toFixedString(investedCap, 4),
        cashBalance: toFixedString(newCashBalance, 4),
        holdingsValue: toFixedString(holdingsVal, 4),
        profitLoss: toFixedString(pnl, 4),
        returnPct: toFixedString(retPct, 4),
      },
      create: {
        portfolioId: portfolio.id,
        date: todayUtc,
        totalValue: toFixedString(totalVal, 4),
        investedCapital: toFixedString(investedCap, 4),
        cashBalance: toFixedString(newCashBalance, 4),
        holdingsValue: toFixedString(holdingsVal, 4),
        profitLoss: toFixedString(pnl, 4),
        returnPct: toFixedString(retPct, 4),
      },
    });

    return createdTx!;
  });
}
