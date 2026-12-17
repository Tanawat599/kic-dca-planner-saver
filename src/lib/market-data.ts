import { PriceSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toFixedString } from "@/lib/finance";

export interface LiveQuoteResult {
  symbol: string;
  price: number;
  previousClose: number;
  dailyChange: number;
  dailyChangePct: number;
  timestamp: Date;
  provider: string;
}

export interface MarketDataProvider {
  name: string;
  fetchQuote(providerSymbol: string): Promise<LiveQuoteResult | null>;
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const quoteMemoryCache = new Map<
  string,
  { quote: LiveQuoteResult; expiresAt: number }
>();

async function fetchWithTimeout(
  url: string,
  timeoutMs = 5000
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; KICPortfolioPlatform/1.0)",
        Accept: "application/json",
      },
      cache: "no-store",
    });
  } finally {
    clearTimeout(id);
  }
}

/**
 * Yahoo Finance Chart API Adapter (stocks, SET .BK, ETFs, Gold GC=F, Forex, Crypto)
 */
export const yahooFinanceProvider: MarketDataProvider = {
  name: "YahooFinance",
  async fetchQuote(providerSymbol: string): Promise<LiveQuoteResult | null> {
    try {
      const encoded = encodeURIComponent(providerSymbol);
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?interval=1d&range=5d`;
      const res = await fetchWithTimeout(url, 5500);
      if (!res.ok) return null;

      const json = (await res.json()) as {
        chart?: {
          result?: Array<{
            meta?: {
              regularMarketPrice?: number;
              chartPreviousClose?: number;
              previousClose?: number;
              regularMarketTime?: number;
            };
          }>;
        };
      };

      const meta = json.chart?.result?.[0]?.meta;
      if (!meta || typeof meta.regularMarketPrice !== "number") {
        return null;
      }

      const price = meta.regularMarketPrice;
      const previousClose =
        typeof meta.previousClose === "number" && meta.previousClose > 0
          ? meta.previousClose
          : typeof meta.chartPreviousClose === "number" && meta.chartPreviousClose > 0
            ? meta.chartPreviousClose
            : price;

      const dailyChange = price - previousClose;
      const dailyChangePct =
        previousClose > 0 ? (dailyChange / previousClose) * 100 : 0;

      const timestamp = meta.regularMarketTime
        ? new Date(meta.regularMarketTime * 1000)
        : new Date();

      return {
        symbol: providerSymbol,
        price,
        previousClose,
        dailyChange,
        dailyChangePct,
        timestamp,
        provider: "YahooFinance",
      };
    } catch {
      return null;
    }
  },
};

/**
 * Open Exchange Rates API Adapter for FX fallback (USDTHB, EURTHB, JPYTHB)
 */
async function fetchOpenErForexRates(): Promise<Record<string, number> | null> {
  try {
    const res = await fetchWithTimeout(
      "https://open.er-api.com/v6/latest/USD",
      5000
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      result?: string;
      rates?: Record<string, number>;
    };
    if (json.result !== "success" || !json.rates?.THB) return null;

    const thbPerUsd = json.rates.THB;
    const eurPerUsd = json.rates.EUR;
    const jpyPerUsd = json.rates.JPY;

    const result: Record<string, number> = {
      USDTHB: thbPerUsd,
    };
    if (eurPerUsd && eurPerUsd > 0) {
      result.EURTHB = thbPerUsd / eurPerUsd;
    }
    if (jpyPerUsd && jpyPerUsd > 0) {
      result.JPYTHB = thbPerUsd / jpyPerUsd;
    }
    return result;
  } catch {
    return null;
  }
}

export interface RefreshSummary {
  updatedLive: number;
  usedCache: number;
  demoUnchanged: number;
  failedSymbols: string[];
  refreshedAt: string;
}

/**
 * Refreshes live prices for supported assets using provider adapters + TTL cache.
 * Never overwrites or labels seeded demo assets as live if API calls fail.
 */
export async function refreshMarketPrices(options?: {
  symbols?: string[];
  force?: boolean;
}): Promise<RefreshSummary> {
  const assets = await prisma.asset.findMany({
    where: options?.symbols?.length
      ? { symbol: { in: options.symbols } }
      : undefined,
  });

  let updatedLive = 0;
  let usedCache = 0;
  let demoUnchanged = 0;
  const failedSymbols: string[] = [];
  const now = Date.now();
  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  // Fetch FX fallback map once if any forex symbols are included
  const hasForex = assets.some((a) => a.assetType === "FOREX");
  const erRates = hasForex ? await fetchOpenErForexRates() : null;

  await Promise.all(
    assets.map(async (asset) => {
      // Assets without an external provider symbol (e.g. Thai local Mutual Funds, GTA Thai Gold Bar) stay DEMO DATA
      if (!asset.providerSymbol) {
        demoUnchanged += 1;
        return;
      }

      const cached = quoteMemoryCache.get(asset.symbol);
      if (!options?.force && cached && cached.expiresAt > now) {
        usedCache += 1;
        if (asset.priceSource === PriceSource.LIVE_API) {
          await prisma.asset.update({
            where: { id: asset.id },
            data: { priceSource: PriceSource.CACHED_API },
          });
        }
        return;
      }

      let quote = await yahooFinanceProvider.fetchQuote(asset.providerSymbol);

      // Forex fallback via Open ER API
      if (!quote && erRates && erRates[asset.symbol]) {
        const prev = Number(asset.previousClose) || erRates[asset.symbol];
        const price = erRates[asset.symbol];
        quote = {
          symbol: asset.symbol,
          price,
          previousClose: prev,
          dailyChange: price - prev,
          dailyChangePct: prev > 0 ? ((price - prev) / prev) * 100 : 0,
          timestamp: new Date(),
          provider: "OpenErApi",
        };
      }

      if (!quote) {
        failedSymbols.push(asset.symbol);
        demoUnchanged += 1;
        return;
      }

      quoteMemoryCache.set(asset.symbol, {
        quote,
        expiresAt: now + CACHE_TTL_MS,
      });

      await prisma.$transaction([
        prisma.asset.update({
          where: { id: asset.id },
          data: {
            currentPrice: toFixedString(quote.price, 6),
            previousClose: toFixedString(quote.previousClose, 6),
            dailyChange: toFixedString(quote.dailyChange, 6),
            dailyChangePct: toFixedString(quote.dailyChangePct, 4),
            priceSource: PriceSource.LIVE_API,
            isDemoSeeded: false,
            lastPriceAt: quote.timestamp,
          },
        }),
        prisma.marketPrice.upsert({
          where: {
            assetId_date: {
              assetId: asset.id,
              date: todayUtc,
            },
          },
          update: {
            close: toFixedString(quote.price, 6),
            source: PriceSource.LIVE_API,
          },
          create: {
            assetId: asset.id,
            date: todayUtc,
            close: toFixedString(quote.price, 6),
            source: PriceSource.LIVE_API,
          },
        }),
      ]);

      updatedLive += 1;
    })
  );

  return {
    updatedLive,
    usedCache,
    demoUnchanged,
    failedSymbols,
    refreshedAt: new Date().toISOString(),
  };
}
