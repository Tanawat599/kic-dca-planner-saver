import { NextResponse } from "next/server";
import { ZodError } from "zod";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/types/dca";

export function apiSuccess<T>(data: T, status = 200) {
  const body: ApiSuccessResponse<T> = {
    success: true,
    data,
  };
  return NextResponse.json(body, { status });
}

export function apiError(
  message: string,
  status: number,
  options?: {
    code?: string;
    details?: Record<string, string[]>;
  }
) {
  const body: ApiErrorResponse = {
    success: false,
    error: {
      message,
      ...(options?.code ? { code: options.code } : {}),
      ...(options?.details ? { details: options.details } : {}),
    },
  };
  return NextResponse.json(body, { status });
}

export function formatZodError(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    if (!fieldErrors[key]) {
      fieldErrors[key] = [];
    }
    fieldErrors[key].push(issue.message);
  }
  return fieldErrors;
}

export async function parseJsonBody(
  request: Request
): Promise<{ data: unknown } | { error: NextResponse }> {
  try {
    const data = await request.json();
    if (data === null || typeof data !== "object" || Array.isArray(data)) {
      return {
        error: apiError("Request body must be a JSON object.", 400, {
          code: "INVALID_JSON",
        }),
      };
    }
    return { data };
  } catch {
    return {
      error: apiError("Invalid JSON payload in request body.", 400, {
        code: "INVALID_JSON",
      }),
    };
  }
}
