import { calculateDca } from "@/lib/dca-calculator";
import { dcaCalculateSchema } from "@/lib/validations/dca";
import {
  apiError,
  apiSuccess,
  formatZodError,
  parseJsonBody,
} from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    const parsedBody = await parseJsonBody(request);
    if ("error" in parsedBody) {
      return parsedBody.error;
    }

    const validation = dcaCalculateSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return apiError("Validation failed. Please check your input values.", 400, {
        code: "VALIDATION_ERROR",
        details: formatZodError(validation.error),
      });
    }

    const result = calculateDca(validation.data);
    return apiSuccess(result, 200);
  } catch (error) {
    if (error instanceof RangeError) {
      return apiError(error.message, 400, { code: "CALCULATION_OUT_OF_RANGE" });
    }
    console.error("[POST /api/calculate] Unexpected error:", error);
    return apiError(
      "An unexpected error occurred while calculating your investment.",
      500,
      { code: "INTERNAL_SERVER_ERROR" }
    );
  }
}
