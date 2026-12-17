import { PortfolioType, TransactionType } from "@prisma/client";
import {
  apiError,
  apiSuccess,
  formatZodError,
  parseJsonBody,
} from "@/lib/api-response";
import { toFixedString } from "@/lib/finance";
import { prisma } from "@/lib/prisma";
import {
  getDemoUser,
  listPortfoliosWithSummary,
} from "@/lib/portfolio-service";
import { createPortfolioSchema } from "@/lib/validations/portfolio";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get("type")?.toUpperCase();
    const type =
      typeParam === "DEMO" || typeParam === "SIMULATED"
        ? (typeParam as PortfolioType)
        : undefined;

    const portfolios = await listPortfoliosWithSummary({ type });
    return apiSuccess({ portfolios });
  } catch (error) {
    console.error("GET /api/portfolios error:", error);
    return apiError("Failed to load portfolios.", 500, {
      code: "PORTFOLIOS_FETCH_ERROR",
    });
  }
}

export async function POST(request: Request) {
  try {
    const parsedBody = await parseJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;

    const validation = createPortfolioSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return apiError("Invalid portfolio data.", 400, {
        code: "VALIDATION_ERROR",
        details: formatZodError(validation.error),
      });
    }

    const { name, description, initialCash } = validation.data;
    const user = await getDemoUser();
    const todayUtc = new Date();
    todayUtc.setUTCHours(0, 0, 0, 0);

    const created = await prisma.$transaction(async (tx) => {
      const portfolio = await tx.portfolio.create({
        data: {
          userId: user.id,
          name,
          description: description || null,
          type: PortfolioType.SIMULATED,
          baseCurrency: "THB",
          initialCash: toFixedString(initialCash, 4),
          cashBalance: toFixedString(initialCash, 4),
          isDefault: false,
        },
      });

      if (initialCash > 0) {
        await tx.transaction.create({
          data: {
            portfolioId: portfolio.id,
            type: TransactionType.DEPOSIT,
            quantity: "0.000000",
            price: "0.000000",
            exchangeRate: "1.000000",
            fee: "0.0000",
            totalAmount: toFixedString(initialCash, 4),
            notes: "Initial simulated virtual cash deposit",
            executedAt: new Date(),
          },
        });
      }

      await tx.portfolioSnapshot.create({
        data: {
          portfolioId: portfolio.id,
          date: todayUtc,
          totalValue: toFixedString(initialCash, 4),
          investedCapital: toFixedString(initialCash, 4),
          cashBalance: toFixedString(initialCash, 4),
          holdingsValue: "0.0000",
          profitLoss: "0.0000",
          returnPct: "0.0000",
        },
      });

      return portfolio;
    });

    return apiSuccess({ id: created.id, name: created.name }, 201);
  } catch (error) {
    console.error("POST /api/portfolios error:", error);
    return apiError("Failed to create simulated portfolio.", 500, {
      code: "PORTFOLIO_CREATE_ERROR",
    });
  }
}
