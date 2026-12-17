import {
  apiError,
  apiSuccess,
  formatZodError,
  parseJsonBody,
} from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { getDemoUser, listFavorites } from "@/lib/portfolio-service";
import { addFavoriteSchema } from "@/lib/validations/portfolio";

export async function GET() {
  try {
    const favorites = await listFavorites();
    return apiSuccess({ favorites });
  } catch (error) {
    console.error("GET /api/favorites error:", error);
    return apiError("Failed to fetch favorites.", 500, {
      code: "FAVORITES_FETCH_ERROR",
    });
  }
}

export async function POST(request: Request) {
  try {
    const parsedBody = await parseJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;

    const validation = addFavoriteSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return apiError("Invalid favorite payload.", 400, {
        code: "VALIDATION_ERROR",
        details: formatZodError(validation.error),
      });
    }

    const user = await getDemoUser();
    const { assetId, notes } = validation.data;

    const asset = await prisma.asset.findUnique({ where: { id: assetId } });
    if (!asset) {
      return apiError("Asset not found.", 404, { code: "ASSET_NOT_FOUND" });
    }

    // Prevent duplicates cleanly using upsert or checking unique constraint
    const existing = await prisma.favorite.findUnique({
      where: { userId_assetId: { userId: user.id, assetId } },
    });

    if (existing) {
      return apiSuccess(
        { id: existing.id, assetId, alreadyFavorited: true },
        200
      );
    }

    const created = await prisma.favorite.create({
      data: {
        userId: user.id,
        assetId,
        notes: notes || null,
      },
    });

    return apiSuccess(
      { id: created.id, assetId: created.assetId, alreadyFavorited: false },
      201
    );
  } catch (error) {
    console.error("POST /api/favorites error:", error);
    return apiError("Failed to add favorite.", 500, {
      code: "FAVORITE_ADD_ERROR",
    });
  }
}
