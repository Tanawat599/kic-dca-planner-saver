import {
  AssetType,
  PortfolioType,
  PriceSource,
  PrismaClient,
  TransactionType,
} from "@prisma/client";
import Decimal from "decimal.js";
import {
  calculateBuyTrade,
  calculateCashFlow,
  calculateSellTrade,
  D,
  toFixedString,
} from "../src/lib/finance";
import { calculateDca } from "../src/lib/dca-calculator";

const prisma = new PrismaClient();

export const DEMO_USER_EMAIL = "demo@kic.ku.ac.th";

// Deterministic PRNG (Mulberry32) so seed data is 100% reproducible
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SeedAssetConfig {
  symbol: string;
  providerSymbol: string | null;
  name: string;
  assetType: AssetType;
  exchange: string;
  currency: "THB" | "USD";
  sector: string;
  description: string;
  startPrice: number;
  annualDrift: number;
  dailyVolatility: number;
  seed: number;
}

const SEED_ASSETS: SeedAssetConfig[] = [
  // Thai Stocks
  {
    symbol: "PTT.BK",
    providerSymbol: "PTT.BK",
    name: "PTT Public Company Limited",
    assetType: AssetType.TH_STOCK,
    exchange: "SET",
    currency: "THB",
    sector: "Energy",
    description: "Thailand's premier integrated energy and petrochemical company.",
    startPrice: 31.75,
    annualDrift: 0.08,
    dailyVolatility: 0.012,
    seed: 101,
  },
  {
    symbol: "AOT.BK",
    providerSymbol: "AOT.BK",
    name: "Airports of Thailand PCL",
    assetType: AssetType.TH_STOCK,
    exchange: "SET",
    currency: "THB",
    sector: "Transportation",
    description: "Operator of Thailand's six major international airports.",
    startPrice: 57.5,
    annualDrift: 0.11,
    dailyVolatility: 0.015,
    seed: 102,
  },
  {
    symbol: "CPALL.BK",
    providerSymbol: "CPALL.BK",
    name: "CP ALL Public Company Limited",
    assetType: AssetType.TH_STOCK,
    exchange: "SET",
    currency: "THB",
    sector: "Commerce",
    description: "Sole operator of 7-Eleven convenience stores in Thailand and Makro/Lotus's parent.",
    startPrice: 55.25,
    annualDrift: 0.09,
    dailyVolatility: 0.013,
    seed: 103,
  },
  {
    symbol: "ADVANC.BK",
    providerSymbol: "ADVANC.BK",
    name: "Advanced Info Service PCL",
    assetType: AssetType.TH_STOCK,
    exchange: "SET",
    currency: "THB",
    sector: "Telecommunications",
    description: "Leading Thai mobile network and digital infrastructure provider (AIS).",
    startPrice: 224.0,
    annualDrift: 0.16,
    dailyVolatility: 0.011,
    seed: 104,
  },
  {
    symbol: "SCB.BK",
    providerSymbol: "SCB.BK",
    name: "SCB X Public Company Limited",
    assetType: AssetType.TH_STOCK,
    exchange: "SET",
    currency: "THB",
    sector: "Financials",
    description: "Major Thai financial technology and banking group.",
    startPrice: 106.5,
    annualDrift: 0.1,
    dailyVolatility: 0.012,
    seed: 105,
  },
  {
    symbol: "BDMS.BK",
    providerSymbol: "BDMS.BK",
    name: "Bangkok Dusit Medical Services PCL",
    assetType: AssetType.TH_STOCK,
    exchange: "SET",
    currency: "THB",
    sector: "Healthcare",
    description: "Largest private hospital network in Thailand and Southeast Asia.",
    startPrice: 26.25,
    annualDrift: 0.12,
    dailyVolatility: 0.011,
    seed: 106,
  },

  // US Stocks
  {
    symbol: "AAPL",
    providerSymbol: "AAPL",
    name: "Apple Inc.",
    assetType: AssetType.US_STOCK,
    exchange: "NASDAQ",
    currency: "USD",
    sector: "Technology",
    description: "Consumer electronics, software, and global services ecosystem leader.",
    startPrice: 192.0,
    annualDrift: 0.18,
    dailyVolatility: 0.014,
    seed: 201,
  },
  {
    symbol: "MSFT",
    providerSymbol: "MSFT",
    name: "Microsoft Corporation",
    assetType: AssetType.US_STOCK,
    exchange: "NASDAQ",
    currency: "USD",
    sector: "Technology",
    description: "Enterprise cloud computing (Azure), productivity software, and AI leader.",
    startPrice: 398.0,
    annualDrift: 0.17,
    dailyVolatility: 0.013,
    seed: 202,
  },
  {
    symbol: "NVDA",
    providerSymbol: "NVDA",
    name: "NVIDIA Corporation",
    assetType: AssetType.US_STOCK,
    exchange: "NASDAQ",
    currency: "USD",
    sector: "Semiconductors",
    description: "Accelerated computing and AI data center GPU architecture pioneer.",
    startPrice: 104.0,
    annualDrift: 0.34,
    dailyVolatility: 0.024,
    seed: 203,
  },
  {
    symbol: "GOOGL",
    providerSymbol: "GOOGL",
    name: "Alphabet Inc.",
    assetType: AssetType.US_STOCK,
    exchange: "NASDAQ",
    currency: "USD",
    sector: "Communication Services",
    description: "Parent company of Google Search, YouTube, Cloud, and DeepMind.",
    startPrice: 158.0,
    annualDrift: 0.16,
    dailyVolatility: 0.015,
    seed: 204,
  },

  // ETFs
  {
    symbol: "VOO",
    providerSymbol: "VOO",
    name: "Vanguard S&P 500 ETF",
    assetType: AssetType.ETF,
    exchange: "NYSE Arca",
    currency: "USD",
    sector: "Broad Market Index",
    description: "Low-cost ETF tracking the S&P 500 large-cap US equity benchmark.",
    startPrice: 486.0,
    annualDrift: 0.15,
    dailyVolatility: 0.009,
    seed: 301,
  },
  {
    symbol: "QQQ",
    providerSymbol: "QQQ",
    name: "Invesco QQQ Trust",
    assetType: AssetType.ETF,
    exchange: "NASDAQ",
    currency: "USD",
    sector: "Growth Index",
    description: "Tracks the Nasdaq-100 Index of top non-financial growth companies.",
    startPrice: 446.0,
    annualDrift: 0.19,
    dailyVolatility: 0.012,
    seed: 302,
  },
  {
    symbol: "SCHD",
    providerSymbol: "SCHD",
    name: "Schwab U.S. Dividend Equity ETF",
    assetType: AssetType.ETF,
    exchange: "NYSE Arca",
    currency: "USD",
    sector: "Dividend Equity",
    description: "Tracks Dow Jones U.S. Dividend 100 high-quality dividend payers.",
    startPrice: 26.8,
    annualDrift: 0.1,
    dailyVolatility: 0.008,
    seed: 303,
  },

  // Mutual Funds (Thai NAV-based)
  {
    symbol: "K-USXNDQ-A(A)",
    providerSymbol: null,
    name: "K-USXNDQ-A(A) Equity Fund",
    assetType: AssetType.MUTUAL_FUND,
    exchange: "Thai Mutual Fund",
    currency: "THB",
    sector: "Global Equity Fund",
    description: "Kasikorn Asset Management feeder fund investing in Nasdaq-100 equities.",
    startPrice: 28.45,
    annualDrift: 0.17,
    dailyVolatility: 0.011,
    seed: 401,
  },
  {
    symbol: "SCBS&P500",
    providerSymbol: null,
    name: "SCB S&P 500 Index Fund",
    assetType: AssetType.MUTUAL_FUND,
    exchange: "Thai Mutual Fund",
    currency: "THB",
    sector: "US Index Fund",
    description: "SCBAM passive mutual fund tracking the S&P 500 index in THB.",
    startPrice: 34.12,
    annualDrift: 0.14,
    dailyVolatility: 0.009,
    seed: 402,
  },
  {
    symbol: "K-GOLD-A(A)",
    providerSymbol: null,
    name: "K-GOLD-A(A) Gold Fund",
    assetType: AssetType.MUTUAL_FUND,
    exchange: "Thai Mutual Fund",
    currency: "THB",
    sector: "Commodity Fund",
    description: "Thai gold feeder fund investing in SPDR Gold Shares with FX hedging.",
    startPrice: 14.85,
    annualDrift: 0.16,
    dailyVolatility: 0.008,
    seed: 403,
  },

  // Gold
  {
    symbol: "XAUUSD",
    providerSymbol: "GC=F",
    name: "Gold Spot (USD / Troy Oz)",
    assetType: AssetType.GOLD,
    exchange: "COMEX / Spot",
    currency: "USD",
    sector: "Precious Metals",
    description: "International spot gold price quoted in US Dollars per troy ounce.",
    startPrice: 2340.0,
    annualDrift: 0.18,
    dailyVolatility: 0.009,
    seed: 501,
  },
  {
    symbol: "GOLD-THB",
    providerSymbol: null,
    name: "Thai Gold Bar 96.5% (1 Baht Weight)",
    assetType: AssetType.GOLD,
    exchange: "GTA Thailand",
    currency: "THB",
    sector: "Precious Metals",
    description: "Thailand Gold Traders Association 96.5% gold bar reference price per 15.244g.",
    startPrice: 40650.0,
    annualDrift: 0.17,
    dailyVolatility: 0.008,
    seed: 502,
  },

  // Forex
  {
    symbol: "USDTHB",
    providerSymbol: "THB=X",
    name: "US Dollar / Thai Baht",
    assetType: AssetType.FOREX,
    exchange: "FX",
    currency: "THB",
    sector: "Currency",
    description: "Spot exchange rate for 1 US Dollar in Thai Baht.",
    startPrice: 35.6,
    annualDrift: -0.02,
    dailyVolatility: 0.0035,
    seed: 601,
  },
  {
    symbol: "EURTHB",
    providerSymbol: "EURTHB=X",
    name: "Euro / Thai Baht",
    assetType: AssetType.FOREX,
    exchange: "FX",
    currency: "THB",
    sector: "Currency",
    description: "Spot exchange rate for 1 Euro in Thai Baht.",
    startPrice: 38.4,
    annualDrift: -0.01,
    dailyVolatility: 0.004,
    seed: 602,
  },
  {
    symbol: "JPYTHB",
    providerSymbol: "JPYTHB=X",
    name: "Japanese Yen / Thai Baht",
    assetType: AssetType.FOREX,
    exchange: "FX",
    currency: "THB",
    sector: "Currency",
    description: "Spot exchange rate for 1 Japanese Yen in Thai Baht.",
    startPrice: 0.232,
    annualDrift: 0.01,
    dailyVolatility: 0.0045,
    seed: 603,
  },

  // Crypto
  {
    symbol: "BTC-USD",
    providerSymbol: "BTC-USD",
    name: "Bitcoin",
    assetType: AssetType.CRYPTO,
    exchange: "Crypto",
    currency: "USD",
    sector: "Digital Assets",
    description: "Leading decentralized cryptocurrency by market capitalization.",
    startPrice: 64200.0,
    annualDrift: 0.3,
    dailyVolatility: 0.028,
    seed: 701,
  },
  {
    symbol: "ETH-USD",
    providerSymbol: "ETH-USD",
    name: "Ethereum",
    assetType: AssetType.CRYPTO,
    exchange: "Crypto",
    currency: "USD",
    sector: "Digital Assets",
    description: "Smart contract blockchain platform powering decentralized applications.",
    startPrice: 3180.0,
    annualDrift: 0.22,
    dailyVolatility: 0.031,
    seed: 702,
  },
];

function formatDateUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function generateDailyDates(totalDays: number): Date[] {
  const dates: Date[] = [];
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - i);
    dates.push(d);
  }
  return dates;
}

function generatePriceSeries(
  cfg: SeedAssetConfig,
  dates: Date[]
): Array<{ date: Date; open: number; high: number; low: number; close: number; volume: number }> {
  const rng = createRng(cfg.seed);
  const dt = 1 / 365;
  let price = cfg.startPrice;
  const series = [];

  for (let i = 0; i < dates.length; i++) {
    // Box-Muller normal random
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);

    const open = price;
    const drift = (cfg.annualDrift - 0.5 * cfg.dailyVolatility * cfg.dailyVolatility) * dt;
    const shock = cfg.dailyVolatility * z;
    // Add gentle seasonal wave for realism
    const wave = Math.sin(i / 42 + cfg.seed) * cfg.dailyVolatility * 0.12;
    const close = Math.max(cfg.startPrice * 0.35, open * Math.exp(drift + shock + wave));
    const spread = Math.abs(close - open) + open * cfg.dailyVolatility * (0.3 + rng() * 0.6);
    const high = Math.max(open, close) + spread * 0.45;
    const low = Math.max(0.0001, Math.min(open, close) - spread * 0.45);
    const volume = Math.round((500_000 + rng() * 4_500_000) * (cfg.assetType === AssetType.FOREX ? 0 : 1));

    series.push({
      date: dates[i],
      open: Number(open.toFixed(4)),
      high: Number(high.toFixed(4)),
      low: Number(low.toFixed(4)),
      close: Number(close.toFixed(4)),
      volume,
    });

    price = close;
  }

  return series;
}

interface ScriptedTx {
  dayIndex: number;
  type: TransactionType;
  symbol?: string;
  quantity?: number;
  amountTHB?: number;
  feeTHB?: number;
  notes: string;
}

async function seedPortfolioWithHistory(params: {
  userId: string;
  name: string;
  description: string;
  type: PortfolioType;
  isDefault: boolean;
  dates: Date[];
  startDayIndex: number;
  assetMap: Map<string, { id: string; currency: string; pricesByDay: number[] }>;
  usdThbByDay: number[];
  txs: ScriptedTx[];
}) {
  const portfolio = await prisma.portfolio.create({
    data: {
      userId: params.userId,
      name: params.name,
      description: params.description,
      type: params.type,
      baseCurrency: "THB",
      initialCash: D(0).toFixed(4),
      cashBalance: D(0).toFixed(4),
      isDefault: params.isDefault,
    },
  });

  let cashBalance = D(0);
  let netInvestedCapital = D(0);
  let initialCashRecorded = D(0);

  const holdingsState = new Map<
    string,
    {
      assetId: string;
      currency: string;
      quantity: Decimal;
      averageCostNative: Decimal;
      totalCostBasisTHB: Decimal;
      realizedPnlTHB: Decimal;
    }
  >();

  const txByDay = new Map<number, ScriptedTx[]>();
  for (const tx of params.txs) {
    const list = txByDay.get(tx.dayIndex) ?? [];
    list.push(tx);
    txByDay.set(tx.dayIndex, list);
  }

  const txRowsToCreate: Array<{
    portfolioId: string;
    assetId: string | null;
    type: TransactionType;
    quantity: string;
    price: string;
    exchangeRate: string;
    fee: string;
    totalAmount: string;
    realizedPnl: string | null;
    notes: string;
    executedAt: Date;
  }> = [];

  const snapshotRowsToCreate: Array<{
    portfolioId: string;
    date: Date;
    totalValue: string;
    investedCapital: string;
    cashBalance: string;
    holdingsValue: string;
    profitLoss: string;
    returnPct: string;
  }> = [];

  for (let day = params.startDayIndex; day < params.dates.length; day++) {
    const date = params.dates[day];
    const usdThb = params.usdThbByDay[day];
    const dayTxs = txByDay.get(day) ?? [];

    for (const tx of dayTxs) {
      if (tx.type === TransactionType.DEPOSIT || tx.type === TransactionType.WITHDRAWAL || tx.type === TransactionType.DIVIDEND) {
        const amount = D(tx.amountTHB ?? 0);
        const fee = D(tx.feeTHB ?? 0);
        const res = calculateCashFlow(tx.type, cashBalance, amount, fee);
        cashBalance = res.newCashBalanceTHB;
        if (tx.type === TransactionType.DEPOSIT) {
          netInvestedCapital = netInvestedCapital.plus(amount);
          if (initialCashRecorded.eq(0)) initialCashRecorded = amount;
        } else if (tx.type === TransactionType.WITHDRAWAL) {
          netInvestedCapital = netInvestedCapital.minus(amount);
        }

        const assetId = tx.symbol ? (params.assetMap.get(tx.symbol)?.id ?? null) : null;
        txRowsToCreate.push({
          portfolioId: portfolio.id,
          assetId,
          type: tx.type,
          quantity: "0.000000",
          price: "0.000000",
          exchangeRate: "1.000000",
          fee: toFixedString(fee, 4),
          totalAmount: toFixedString(amount, 4),
          realizedPnl: tx.type === TransactionType.DIVIDEND ? toFixedString(res.netAmountTHB, 4) : null,
          notes: tx.notes,
          executedAt: date,
        });
      } else if (tx.type === TransactionType.BUY && tx.symbol && tx.quantity) {
        const asset = params.assetMap.get(tx.symbol);
        if (!asset) continue;
        const priceNative = asset.pricesByDay[day];
        const fx = asset.currency === "USD" ? usdThb : 1;
        const fee = tx.feeTHB ?? 0;
        const existing = holdingsState.get(tx.symbol) ?? {
          assetId: asset.id,
          currency: asset.currency,
          quantity: D(0),
          averageCostNative: D(0),
          totalCostBasisTHB: D(0),
          realizedPnlTHB: D(0),
        };

        const buyRes = calculateBuyTrade({
          cashBalanceTHB: cashBalance,
          currentQuantity: existing.quantity,
          currentAverageCostNative: existing.averageCostNative,
          currentCostBasisTHB: existing.totalCostBasisTHB,
          quantity: tx.quantity,
          priceNative,
          exchangeRateToTHB: fx,
          feeTHB: fee,
        });

        cashBalance = buyRes.newCashBalanceTHB;
        holdingsState.set(tx.symbol, {
          ...existing,
          quantity: buyRes.newQuantity,
          averageCostNative: buyRes.newAverageCostNative,
          totalCostBasisTHB: buyRes.newCostBasisTHB,
        });

        txRowsToCreate.push({
          portfolioId: portfolio.id,
          assetId: asset.id,
          type: TransactionType.BUY,
          quantity: toFixedString(tx.quantity, 6),
          price: toFixedString(priceNative, 6),
          exchangeRate: toFixedString(fx, 6),
          fee: toFixedString(fee, 4),
          totalAmount: toFixedString(buyRes.totalCostTHB, 4),
          realizedPnl: null,
          notes: tx.notes,
          executedAt: date,
        });
      } else if (tx.type === TransactionType.SELL && tx.symbol && tx.quantity) {
        const asset = params.assetMap.get(tx.symbol);
        const existing = holdingsState.get(tx.symbol);
        if (!asset || !existing) continue;
        const priceNative = asset.pricesByDay[day];
        const fx = asset.currency === "USD" ? usdThb : 1;
        const fee = tx.feeTHB ?? 0;

        const sellRes = calculateSellTrade({
          cashBalanceTHB: cashBalance,
          currentQuantity: existing.quantity,
          currentAverageCostNative: existing.averageCostNative,
          currentCostBasisTHB: existing.totalCostBasisTHB,
          quantity: tx.quantity,
          priceNative,
          exchangeRateToTHB: fx,
          feeTHB: fee,
        });

        cashBalance = sellRes.newCashBalanceTHB;
        holdingsState.set(tx.symbol, {
          ...existing,
          quantity: sellRes.newQuantity,
          averageCostNative: sellRes.newAverageCostNative,
          totalCostBasisTHB: sellRes.newCostBasisTHB,
          realizedPnlTHB: existing.realizedPnlTHB.plus(sellRes.realizedPnlTHB),
        });

        txRowsToCreate.push({
          portfolioId: portfolio.id,
          assetId: asset.id,
          type: TransactionType.SELL,
          quantity: toFixedString(tx.quantity, 6),
          price: toFixedString(priceNative, 6),
          exchangeRate: toFixedString(fx, 6),
          fee: toFixedString(fee, 4),
          totalAmount: toFixedString(sellRes.netProceedsTHB, 4),
          realizedPnl: toFixedString(sellRes.realizedPnlTHB, 4),
          notes: tx.notes,
          executedAt: date,
        });
      }
    }

    // Compute end-of-day holdings market value in THB
    let holdingsValue = D(0);
    for (const [symbol, h] of holdingsState.entries()) {
      if (h.quantity.lte(0)) continue;
      const asset = params.assetMap.get(symbol)!;
      const priceNative = asset.pricesByDay[day];
      const fx = asset.currency === "USD" ? usdThb : 1;
      holdingsValue = holdingsValue.plus(h.quantity.mul(priceNative).mul(fx));
    }

    const totalValue = holdingsValue.plus(cashBalance);
    const profitLoss = totalValue.minus(netInvestedCapital);
    const returnPct = netInvestedCapital.gt(0)
      ? profitLoss.div(netInvestedCapital).mul(100)
      : D(0);

    snapshotRowsToCreate.push({
      portfolioId: portfolio.id,
      date,
      totalValue: toFixedString(totalValue, 4),
      investedCapital: toFixedString(netInvestedCapital, 4),
      cashBalance: toFixedString(cashBalance, 4),
      holdingsValue: toFixedString(holdingsValue, 4),
      profitLoss: toFixedString(profitLoss, 4),
      returnPct: toFixedString(returnPct, 4),
    });
  }

  // Persist transactions, holdings, snapshots, and final portfolio cash balance
  if (txRowsToCreate.length > 0) {
    await prisma.transaction.createMany({ data: txRowsToCreate });
  }

  const activeHoldings = Array.from(holdingsState.values()).filter((h) => h.quantity.gt(0));
  if (activeHoldings.length > 0) {
    await prisma.holding.createMany({
      data: activeHoldings.map((h) => ({
        portfolioId: portfolio.id,
        assetId: h.assetId,
        quantity: toFixedString(h.quantity, 6),
        averageCost: toFixedString(h.averageCostNative, 6),
        totalCostBasis: toFixedString(h.totalCostBasisTHB, 4),
        realizedPnl: toFixedString(h.realizedPnlTHB, 4),
      })),
    });
  }

  if (snapshotRowsToCreate.length > 0) {
    await prisma.portfolioSnapshot.createMany({ data: snapshotRowsToCreate });
  }

  await prisma.portfolio.update({
    where: { id: portfolio.id },
    data: {
      initialCash: toFixedString(initialCashRecorded, 4),
      cashBalance: toFixedString(cashBalance, 4),
    },
  });

  return portfolio;
}

async function main() {
  console.log("Seeding KIC Investment Portfolio Platform (DEMO DATA)...");

  // 1. Upsert local demo user
  const user = await prisma.user.upsert({
    where: { email: DEMO_USER_EMAIL },
    update: { name: "KIC Demo Investor", baseCurrency: "THB" },
    create: {
      email: DEMO_USER_EMAIL,
      name: "KIC Demo Investor",
      baseCurrency: "THB",
    },
  });

  // Clean previous seeded demo portfolios/favorites/prices for deterministic re-seeding
  await prisma.portfolio.deleteMany({ where: { userId: user.id } });
  await prisma.favorite.deleteMany({ where: { userId: user.id } });

  const TOTAL_DAYS = 550;
  const dates = generateDailyDates(TOTAL_DAYS);
  const assetMap = new Map<string, { id: string; currency: string; pricesByDay: number[] }>();

  // 2. Upsert Assets & Historical MarketPrices
  for (const cfg of SEED_ASSETS) {
    const series = generatePriceSeries(cfg, dates);
    const latest = series[series.length - 1];
    const prev = series[series.length - 2];
    const dailyChange = Number((latest.close - prev.close).toFixed(6));
    const dailyChangePct =
      prev.close > 0 ? Number((((latest.close - prev.close) / prev.close) * 100).toFixed(4)) : 0;

    const asset = await prisma.asset.upsert({
      where: { symbol: cfg.symbol },
      update: {
        providerSymbol: cfg.providerSymbol,
        name: cfg.name,
        assetType: cfg.assetType,
        exchange: cfg.exchange,
        currency: cfg.currency,
        sector: cfg.sector,
        description: cfg.description,
        isDemoSeeded: true,
        currentPrice: toFixedString(latest.close, 6),
        previousClose: toFixedString(prev.close, 6),
        dailyChange: toFixedString(dailyChange, 6),
        dailyChangePct: toFixedString(dailyChangePct, 4),
        priceSource: PriceSource.SEEDED_DEMO,
        lastPriceAt: latest.date,
      },
      create: {
        symbol: cfg.symbol,
        providerSymbol: cfg.providerSymbol,
        name: cfg.name,
        assetType: cfg.assetType,
        exchange: cfg.exchange,
        currency: cfg.currency,
        sector: cfg.sector,
        description: cfg.description,
        isDemoSeeded: true,
        currentPrice: toFixedString(latest.close, 6),
        previousClose: toFixedString(prev.close, 6),
        dailyChange: toFixedString(dailyChange, 6),
        dailyChangePct: toFixedString(dailyChangePct, 4),
        priceSource: PriceSource.SEEDED_DEMO,
        lastPriceAt: latest.date,
      },
    });

    await prisma.marketPrice.deleteMany({ where: { assetId: asset.id } });
    await prisma.marketPrice.createMany({
      data: series.map((pt) => ({
        assetId: asset.id,
        date: pt.date,
        open: toFixedString(pt.open, 6),
        high: toFixedString(pt.high, 6),
        low: toFixedString(pt.low, 6),
        close: toFixedString(pt.close, 6),
        volume: toFixedString(pt.volume, 4),
        source: PriceSource.SEEDED_DEMO,
      })),
    });

    assetMap.set(cfg.symbol, {
      id: asset.id,
      currency: cfg.currency,
      pricesByDay: series.map((s) => s.close),
    });
  }

  const usdThbByDay = assetMap.get("USDTHB")!.pricesByDay;

  // 3. Seed Primary Demo Portfolio (18 months of DCA + realistic trades)
  const coreTxs: ScriptedTx[] = [
    // Initial deposit & starter allocation (Day 0)
    { dayIndex: 0, type: TransactionType.DEPOSIT, amountTHB: 300000, notes: "Initial portfolio funding (DEMO DATA)" },
    { dayIndex: 2, type: TransactionType.BUY, symbol: "VOO", quantity: 4.5, feeTHB: 120, notes: "Core S&P 500 ETF position" },
    { dayIndex: 5, type: TransactionType.BUY, symbol: "PTT.BK", quantity: 1200, feeTHB: 65, notes: "Thai energy dividend core" },
    { dayIndex: 8, type: TransactionType.BUY, symbol: "AAPL", quantity: 6, feeTHB: 85, notes: "US large-cap tech allocation" },
    { dayIndex: 12, type: TransactionType.BUY, symbol: "GOLD-THB", quantity: 1.5, feeTHB: 150, notes: "Gold inflation hedge" },
    { dayIndex: 18, type: TransactionType.BUY, symbol: "K-USXNDQ-A(A)", quantity: 1200, feeTHB: 50, notes: "Thai mutual fund Nasdaq exposure" },

    // Monthly DCA deposits & buys
    { dayIndex: 45, type: TransactionType.DEPOSIT, amountTHB: 50000, notes: "Monthly DCA contribution" },
    { dayIndex: 46, type: TransactionType.BUY, symbol: "NVDA", quantity: 8, feeTHB: 75, notes: "AI semiconductor growth entry" },
    { dayIndex: 48, type: TransactionType.BUY, symbol: "ADVANC.BK", quantity: 100, feeTHB: 45, notes: "Thai telecom dividend stock" },

    { dayIndex: 105, type: TransactionType.DEPOSIT, amountTHB: 75000, notes: "Quarterly capital top-up" },
    { dayIndex: 108, type: TransactionType.BUY, symbol: "QQQ", quantity: 2.5, feeTHB: 90, notes: "Growth ETF addition" },
    { dayIndex: 112, type: TransactionType.BUY, symbol: "BDMS.BK", quantity: 1000, feeTHB: 50, notes: "Defensive Thai healthcare" },

    { dayIndex: 180, type: TransactionType.DIVIDEND, symbol: "PTT.BK", amountTHB: 1440, feeTHB: 144, notes: "Interim dividend payout (10% WHT)" },
    { dayIndex: 195, type: TransactionType.DEPOSIT, amountTHB: 75000, notes: "Semi-annual DCA top-up" },
    { dayIndex: 198, type: TransactionType.BUY, symbol: "MSFT", quantity: 3, feeTHB: 85, notes: "Enterprise cloud & AI leader" },
    { dayIndex: 205, type: TransactionType.BUY, symbol: "SCBS&P500", quantity: 800, feeTHB: 35, notes: "THB-denominated S&P 500 fund" },

    { dayIndex: 290, type: TransactionType.DEPOSIT, amountTHB: 80000, notes: "Annual bonus investment" },
    { dayIndex: 292, type: TransactionType.BUY, symbol: "VOO", quantity: 2.5, feeTHB: 95, notes: "DCA into S&P 500" },
    { dayIndex: 296, type: TransactionType.BUY, symbol: "GOLD-THB", quantity: 0.75, feeTHB: 100, notes: "Rebalance gold allocation" },

    // Partial profit taking on NVDA
    { dayIndex: 360, type: TransactionType.SELL, symbol: "NVDA", quantity: 2, feeTHB: 60, notes: "Trimmed NVDA position to lock in partial profit" },
    { dayIndex: 365, type: TransactionType.DIVIDEND, symbol: "ADVANC.BK", amountTHB: 980, feeTHB: 98, notes: "Annual telecom dividend (10% WHT)" },

    { dayIndex: 430, type: TransactionType.DEPOSIT, amountTHB: 70000, notes: "Continued DCA funding" },
    { dayIndex: 432, type: TransactionType.BUY, symbol: "AAPL", quantity: 4, feeTHB: 75, notes: "Added to Apple on pullback" },
    { dayIndex: 436, type: TransactionType.BUY, symbol: "CPALL.BK", quantity: 400, feeTHB: 45, notes: "Thai domestic retail exposure" },

    { dayIndex: 510, type: TransactionType.BUY, symbol: "QQQ", quantity: 1.5, feeTHB: 70, notes: "Recent ETF DCA buy" },
  ];

  await seedPortfolioWithHistory({
    userId: user.id,
    name: "KIC Core Growth (DEMO DATA)",
    description:
      "Multi-asset demo portfolio combining Thai stocks, US equities, ETFs, mutual funds, and gold.",
    type: PortfolioType.DEMO,
    isDefault: true,
    dates,
    startDayIndex: 0,
    assetMap,
    usdThbByDay,
    txs: coreTxs,
  });

  // 4. Seed Simulated Paper Trading Portfolio
  const simStartDay = TOTAL_DAYS - 95;
  const simTxs: ScriptedTx[] = [
    { dayIndex: simStartDay, type: TransactionType.DEPOSIT, amountTHB: 500000, notes: "Starting virtual paper-trading capital" },
    { dayIndex: simStartDay + 3, type: TransactionType.BUY, symbol: "VOO", quantity: 4, feeTHB: 100, notes: "Simulated S&P 500 entry" },
    { dayIndex: simStartDay + 12, type: TransactionType.BUY, symbol: "NVDA", quantity: 10, feeTHB: 85, notes: "Simulated AI momentum trade" },
    { dayIndex: simStartDay + 25, type: TransactionType.BUY, symbol: "PTT.BK", quantity: 1500, feeTHB: 75, notes: "Simulated SET blue-chip buy" },
    { dayIndex: simStartDay + 45, type: TransactionType.BUY, symbol: "GOLD-THB", quantity: 1, feeTHB: 100, notes: "Simulated Thai gold hedge" },
    { dayIndex: simStartDay + 68, type: TransactionType.SELL, symbol: "NVDA", quantity: 3, feeTHB: 60, notes: "Simulated partial take-profit" },
  ];

  await seedPortfolioWithHistory({
    userId: user.id,
    name: "Paper Trading Sandbox (SIMULATED)",
    description:
      "Virtual paper-trading portfolio with ฿500,000 starting cash to test strategies risk-free.",
    type: PortfolioType.SIMULATED,
    isDefault: false,
    dates,
    startDayIndex: simStartDay,
    assetMap,
    usdThbByDay,
    txs: simTxs,
  });

  // 5. Seed Favorites / Watchlist
  const favoriteSymbols = [
    { symbol: "AAPL", notes: "Core US tech holding" },
    { symbol: "NVDA", notes: "Watch AI data center earnings" },
    { symbol: "VOO", notes: "Long-term DCA S&P 500 ETF" },
    { symbol: "PTT.BK", notes: "High dividend yield SET stock" },
    { symbol: "GOLD-THB", notes: "Thai gold 96.5% hedge" },
    { symbol: "USDTHB", notes: "Monitor FX rate for US buys" },
    { symbol: "BTC-USD", notes: "Digital asset watchlist" },
  ];

  for (const fav of favoriteSymbols) {
    const asset = assetMap.get(fav.symbol);
    if (!asset) continue;
    await prisma.favorite.upsert({
      where: { userId_assetId: { userId: user.id, assetId: asset.id } },
      update: { notes: fav.notes },
      create: { userId: user.id, assetId: asset.id, notes: fav.notes },
    });
  }

  // 6. Seed Sample DCA Investment Plans (only if table is empty so user plans are preserved)
  const existingPlansCount = await prisma.investmentPlan.count();
  if (existingPlansCount === 0) {
    const samplePlans = [
      {
        name: "S&P 500 Retirement DCA (DEMO DATA)",
        description: "Consistent monthly ฿10,000 investment into global index ETFs for 20 years.",
        initialInvestment: 100000,
        monthlyInvestment: 10000,
        durationYears: 20,
        annualReturnRate: 8.5,
      },
      {
        name: "First ฿1M Education & Freedom Fund (DEMO DATA)",
        description: "Disciplined student-to-young-professional DCA plan at ฿5,000/month.",
        initialInvestment: 25000,
        monthlyInvestment: 5000,
        durationYears: 10,
        annualReturnRate: 7.5,
      },
    ];

    for (const p of samplePlans) {
      const calc = calculateDca({
        initialInvestment: p.initialInvestment,
        monthlyInvestment: p.monthlyInvestment,
        durationYears: p.durationYears,
        annualReturnRate: p.annualReturnRate,
      });
      await prisma.investmentPlan.create({
        data: {
          userId: user.id,
          name: p.name,
          description: p.description,
          initialInvestment: p.initialInvestment,
          monthlyInvestment: p.monthlyInvestment,
          durationYears: p.durationYears,
          annualReturnRate: p.annualReturnRate,
          totalPrincipal: calc.totalPrincipal,
          compoundProfit: calc.compoundProfit,
          totalValue: calc.totalValue,
          yearlyBreakdown: calc.yearlyBreakdown as unknown as object,
        },
      });
    }
  }

  console.log(
    `Seed complete: ${SEED_ASSETS.length} assets, ${TOTAL_DAYS} daily price points each (${formatDateUTC(dates[0])} to ${formatDateUTC(dates[dates.length - 1])}), 2 portfolios, ${favoriteSymbols.length} favorites.`
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
