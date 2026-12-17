import { AssetType } from "@prisma/client";
import { apiError, apiSuccess } from "@/lib/api-response";
import { listAssetsWithUserContext } from "@/lib/portfolio-service";

const VALID_TYPES = new Set<string>([
  "ALL",
  ...Object.values(AssetType),
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const rawType = (searchParams.get("type") ?? "ALL").toUpperCase();
    const assetType = VALID_TYPES.has(rawType)
      ? (rawType as AssetType | "ALL")
      : "ALL";

    const data = await listAssetsWithUserContext({ search, assetType });
    return apiSuccess(data);
  } catch (error) {
    console.error("GET /api/markets error:", error);
    return apiError("Failed to fetch market assets.", 500, {
      code: "MARKETS_FETCH_ERROR",
    });
  }
}
