export type AssetTypeValue =
  | "TH_STOCK"
  | "US_STOCK"
  | "ETF"
  | "MUTUAL_FUND"
  | "GOLD"
  | "FOREX"
  | "CRYPTO";

export type PriceSourceValue = "LIVE_API" | "CACHED_API" | "SEEDED_DEMO";
export type PortfolioTypeValue = "DEMO" | "SIMULATED";
export type TransactionTypeValue =
  | "BUY"
  | "SELL"
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "DIVIDEND";
export type TimeframeValue = "1W" | "1M" | "6M" | "1Y" | "ALL";

export interface AssetDTO {
  id: string;
  symbol: string;
  providerSymbol: string | null;
  name: string;
  assetType: AssetTypeValue;
  exchange: string;
  currency: string;
  sector: string | null;
  description: string | null;
  isDemoSeeded: boolean;
  currentPrice: number;
  previousClose: number;
  dailyChange: number;
  dailyChangePct: number;
  priceSource: PriceSourceValue;
  lastPriceAt: string;
  isFavorite?: boolean;
  userHoldingSummary?: {
    totalQuantity: number;
    weightedAverageCostNative: number;
    totalCostBasisTHB: number;
    marketValueTHB: number;
    unrealizedPnlTHB: number;
    unrealizedReturnPct: number;
    portfolioCount: number;
  } | null;
}

export interface MarketPricePointDTO {
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number;
  volume: number | null;
  source: PriceSourceValue;
}

export interface HoldingDTO {
  id: string;
  portfolioId: string;
  portfolioName?: string;
  portfolioType?: PortfolioTypeValue;
  assetId: string;
  symbol: string;
  name: string;
  assetType: AssetTypeValue;
  exchange: string;
  currency: string;
  priceSource: PriceSourceValue;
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
  weightPct: number;
  isFavorite: boolean;
}

export interface TransactionDTO {
  id: string;
  portfolioId: string;
  portfolioName?: string;
  portfolioType?: PortfolioTypeValue;
  assetId: string | null;
  assetSymbol: string | null;
  assetName: string | null;
  assetCurrency: string | null;
  type: TransactionTypeValue;
  quantity: number;
  price: number;
  exchangeRate: number;
  fee: number;
  totalAmount: number;
  realizedPnl: number | null;
  notes: string | null;
  executedAt: string;
}

export interface AllocationSliceDTO {
  key: string;
  label: string;
  valueTHB: number;
  weightPct: number;
  color: string;
}

export interface SnapshotDTO {
  date: string;
  totalValue: number;
  investedCapital: number;
  cashBalance: number;
  holdingsValue: number;
  profitLoss: number;
  returnPct: number;
}

export interface PortfolioSummaryDTO {
  id: string;
  name: string;
  description: string | null;
  type: PortfolioTypeValue;
  baseCurrency: string;
  isDefault: boolean;
  cashBalanceTHB: number;
  holdingsValueTHB: number;
  totalValueTHB: number;
  investedCapitalTHB: number;
  totalProfitLossTHB: number;
  totalReturnPct: number;
  unrealizedPnlTHB: number;
  realizedPnlTHB: number;
  dailyPnlTHB: number;
  dailyPnlPct: number;
  holdingsCount: number;
  updatedAt: string;
}

export interface PortfolioDetailDTO extends PortfolioSummaryDTO {
  usdThbRate: number;
  holdings: HoldingDTO[];
  allocationByType: AllocationSliceDTO[];
  snapshots: SnapshotDTO[];
  periodPerformance: {
    timeframe: TimeframeValue;
    startDate: string | null;
    endDate: string | null;
    currentValue: number;
    investedCapital: number;
    profitLossTHB: number;
    returnPct: number;
    periodChangeTHB: number;
    periodChangePct: number;
  };
  recentTransactions: TransactionDTO[];
}

export interface AssetDetailDTO {
  asset: AssetDTO;
  usdThbRate: number;
  history: MarketPricePointDTO[];
  holdings: HoldingDTO[];
  transactions: TransactionDTO[];
}

export interface FavoriteDTO {
  id: string;
  assetId: string;
  notes: string | null;
  createdAt: string;
  asset: AssetDTO;
}
