import {
  apiError,
  apiSuccess,
  formatZodError,
  parseJsonBody,
} from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { getDemoUser, getPortfolioDetail } from "@/lib/portfolio-service";
import {
  timeframeSchema,
  updatePortfolioSchema,
} from "@/lib/validations/portfolio";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const parsedRange = timeframeSchema.safeParse(
      (searchParams.get("range") ?? "ALL").toUpperCase()
    );
    const timeframe = parsedRange.success ? parsedRange.data : "ALL";

    const detail = await getPortfolioDetail(id, timeframe);
    if (!detail) {
      return apiError("Portfolio not found.", 404, {
        code: "PORTFOLIO_NOT_FOUND",
      });
    }

    return apiSuccess(detail);
  } catch (error) {
    console.error("GET /api/portfolios/[id] error:", error);
    return apiError("Failed to load portfolio details.", 500, {
      code: "PORTFOLIO_DETAIL_ERROR",
    });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const parsedBody = await parseJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;

    const validation = updatePortfolioSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return apiError("Invalid portfolio update payload.", 400, {
        code: "VALIDATION_ERROR",
        details: formatZodError(validation.error),
      });
    }

    const user = await getDemoUser();
    const existing = await prisma.portfolio.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) {
      return apiError("Portfolio not found.", 404, {
        code: "PORTFOLIO_NOT_FOUND",
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (validation.data.isDefault) {
        await tx.portfolio.updateMany({
          where: { userId: user.id },
          data: { isDefault: false },
        });
      }
      return tx.portfolio.update({
        where: { id },
        data: {
          ...(validation.data.name !== undefined
            ? { name: validation.data.name }
            : {}),
          ...(validation.data.description !== undefined
            ? { description: validation.data.description }
            : {}),
          ...(validation.data.isDefault !== undefined
            ? { isDefault: validation.data.isDefault }
            : {}),
        },
      });
    });

    return apiSuccess({ id: updated.id, name: updated.name });
  } catch (error) {
    console.error("PATCH /api/portfolios/[id] error:", error);
    return apiError("Failed to update portfolio.", 500, {
      code: "PORTFOLIO_UPDATE_ERROR",
    });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getDemoUser();

    const existing = await prisma.portfolio.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) {
      return apiError("Portfolio not found.", 404, {
        code: "PORTFOLIO_NOT_FOUND",
      });
    }

    await prisma.portfolio.delete({ where: { id } });
    return apiSuccess({ deletedId: id });
  } catch (error) {
    console.error("DELETE /api/portfolios/[id] error:", error);
    return apiError("Failed to delete portfolio.", 500, {
      code: "PORTFOLIO_DELETE_ERROR",
    });
  }
}
