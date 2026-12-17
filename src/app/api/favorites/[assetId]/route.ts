import { apiError, apiSuccess } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { getDemoUser } from "@/lib/portfolio-service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ assetId: string }> }
) {
  try {
    const { assetId } = await context.params;
    const user = await getDemoUser();

    await prisma.favorite.deleteMany({
      where: {
        userId: user.id,
        assetId,
      },
    });

    return apiSuccess({ removedAssetId: assetId });
  } catch (error) {
    console.error("DELETE /api/favorites/[assetId] error:", error);
    return apiError("Failed to remove favorite.", 500, {
      code: "FAVORITE_DELETE_ERROR",
    });
  }
}
