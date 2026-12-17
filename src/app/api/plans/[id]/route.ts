import { planIdSchema } from "@/lib/validations/dca";
import {
  deleteInvestmentPlan,
  getInvestmentPlanById,
} from "@/lib/plans-repository";
import { apiError, apiSuccess } from "@/lib/api-response";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const parsedId = planIdSchema.safeParse(id);
    if (!parsedId.success) {
      return apiError("Invalid plan ID.", 400, { code: "INVALID_ID" });
    }

    const plan = await getInvestmentPlanById(parsedId.data);
    if (!plan) {
      return apiError("Investment plan not found.", 404, { code: "NOT_FOUND" });
    }

    return apiSuccess(plan, 200);
  } catch (error) {
    console.error("[GET /api/plans/[id]] Unexpected error:", error);
    return apiError(
      "Failed to retrieve investment plan details.",
      500,
      { code: "INTERNAL_SERVER_ERROR" }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const parsedId = planIdSchema.safeParse(id);
    if (!parsedId.success) {
      return apiError("Invalid plan ID.", 400, { code: "INVALID_ID" });
    }

    const deleted = await deleteInvestmentPlan(parsedId.data);
    if (!deleted) {
      return apiError("Investment plan not found.", 404, { code: "NOT_FOUND" });
    }

    return apiSuccess({ id: deleted.id, deleted: true }, 200);
  } catch (error) {
    console.error("[DELETE /api/plans/[id]] Unexpected error:", error);
    return apiError(
      "Failed to delete the investment plan.",
      500,
      { code: "INTERNAL_SERVER_ERROR" }
    );
  }
}
