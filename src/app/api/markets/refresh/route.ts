import { apiError, apiSuccess } from "@/lib/api-response";
import { refreshMarketPrices } from "@/lib/market-data";

export async function POST(request: Request) {
  try {
    let symbols: string[] | undefined;
    let force = false;
    try {
      const body = (await request.json()) as {
        symbols?: string[];
        force?: boolean;
      };
      if (Array.isArray(body?.symbols)) {
        symbols = body.symbols.filter((s) => typeof s === "string");
      }
      if (typeof body?.force === "boolean") {
        force = body.force;
      }
    } catch {
      // Optional JSON body
    }

    const summary = await refreshMarketPrices({ symbols, force });
    return apiSuccess(summary);
  } catch (error) {
    console.error("POST /api/markets/refresh error:", error);
    return apiError("Failed to refresh live market prices.", 500, {
      code: "MARKET_REFRESH_ERROR",
    });
  }
}
