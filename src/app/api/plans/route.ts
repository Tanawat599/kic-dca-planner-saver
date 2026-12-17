import { createPlanSchema } from "@/lib/validations/dca";
import {
  createInvestmentPlan,
  listInvestmentPlans,
} from "@/lib/plans-repository";
import {
  apiError,
  apiSuccess,
  formatZodError,
  parseJsonBody,
} from "@/lib/api-response";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const sortParam = searchParams.get("sort");
    const sort = sortParam === "oldest" ? "oldest" : "newest";

    const plans = await listInvestmentPlans({ search, sort });
    return apiSuccess(plans, 200);
  } catch (error) {
    console.error("[GET /api/plans] Unexpected error:", error);
    return apiError(
      "Failed to retrieve saved investment plans.",
      500,
      { code: "INTERNAL_SERVER_ERROR" }
    );
  }
}

export async function POST(request: Request) {
  try {
    const parsedBody = await parseJsonBody(request);
    if ("error" in parsedBody) {
      return parsedBody.error;
    }

    const validation = createPlanSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return apiError("Validation failed. Please check your plan details.", 400, {
        code: "VALIDATION_ERROR",
        details: formatZodError(validation.error),
      });
    }

    const plan = await createInvestmentPlan(validation.data);
    return apiSuccess(plan, 201);
  } catch (error) {
    if (error instanceof RangeError) {
      return apiError(error.message, 400, { code: "CALCULATION_OUT_OF_RANGE" });
    }
    console.error("[POST /api/plans] Unexpected error:", error);
    return apiError(
      "Failed to save your investment plan. Please try again.",
      500,
      { code: "INTERNAL_SERVER_ERROR" }
    );
  }
}
