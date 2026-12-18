import type { AssetTypeValue, PriceSourceValue } from "@/types/portfolio";

export function formatTHB(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return amount < 0 ? `-฿${formatted}` : `฿${formatted}`;
}

export function formatSignedTHB(amount: number): string {
  if (amount > 0) return `+${formatTHB(amount)}`;
  return formatTHB(amount);
}

export function formatCurrency(amount: number, currency = "THB"): string {
  const abs = Math.abs(amount);
  const decimals = currency === "THB" && abs >= 1000 ? 2 : abs < 1 ? 4 : 2;
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs);
  const prefix =
    currency === "THB" ? "฿" : currency === "USD" ? "$" : `${currency} `;
  return amount < 0 ? `-${prefix}${formatted}` : `${prefix}${formatted}`;
}

export function formatSignedCurrency(amount: number, currency = "THB"): string {
  if (amount > 0) return `+${formatCurrency(amount, currency)}`;
  return formatCurrency(amount, currency);
}

export function formatTHBCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  if (abs >= 1_000_000_000) {
    return `${sign}฿${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}฿${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}฿${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}฿${abs.toFixed(0)}`;
}

export function formatPercent(value: number, showSign = false): string {
  const sign = showSign && value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function formatQuantity(qty: number): string {
  if (Number.isInteger(qty)) {
    return new Intl.NumberFormat("en-US").format(qty);
  }
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(qty);
}

export function formatDate(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Bangkok",
  }).format(date);
}

export const ASSET_TYPE_META: Record<
  AssetTypeValue,
  { label: string; shortLabel: string; color: string }
> = {
  TH_STOCK: { label: "Thai Stocks", shortLabel: "TH Stock", color: "#6D28D9" },
  US_STOCK: { label: "US Stocks", shortLabel: "US Stock", color: "#2563EB" },
  ETF: { label: "ETFs", shortLabel: "ETF", color: "#0EA5E9" },
  MUTUAL_FUND: { label: "Mutual Funds", shortLabel: "Fund", color: "#14B8A6" },
  GOLD: { label: "Gold", shortLabel: "Gold", color: "#F59E0B" },
  FOREX: { label: "Forex", shortLabel: "FX", color: "#EC4899" },
  CRYPTO: { label: "Crypto", shortLabel: "Crypto", color: "#8B5CF6" },
};

export function getPriceSourceLabel(source: PriceSourceValue): {
  label: string;
  tone: "live" | "cached" | "demo";
} {
  if (source === "LIVE_API") return { label: "Live API", tone: "live" };
  if (source === "CACHED_API") return { label: "Cached API", tone: "cached" };
  return { label: "Demo Data", tone: "demo" };
}
