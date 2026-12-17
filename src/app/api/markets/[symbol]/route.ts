import { apiError, apiSuccess } from "@/lib/api-response";
import { getAssetDetail } from "@/lib/portfolio-service";
import { timeframeSchema } from "@/lib/validations/portfolio";

export async function GET(
  request: Request,
  context: { params: Promise<{ symbol: string }> }
) {
  try {
    const { symbol } = await context.params;
    const { searchParams } = new URL(request.url);
    const parsedRange = timeframeSchema.safeParse(
      (searchParams.get("range") ?? "1Y").toUpperCase()
    );
    const timeframe = parsedRange.success ? parsedRange.data : "1Y";

    const detail = await getAssetDetail(symbol, timeframe);
    if (!detail) {
      return apiError(`Asset '${symbol}' not found.`, 404, {
        code: "ASSET_NOT_FOUND",
      });
    }

    return apiSuccess(detail);
  } catch (error) {
    console.error("GET /api/markets/[symbol] error:", error);
    return apiError("Failed to fetch asset details.", 500, {
      code: "ASSET_DETAIL_ERROR",
    });
  }
}
