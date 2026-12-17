import { TransactionType } from "@prisma/client";
import {
  apiError,
  apiSuccess,
  formatZodError,
  parseJsonBody,
} from "@/lib/api-response";
import { roundTo } from "@/lib/finance";
import { prisma } from "@/lib/prisma";
import {
  executePortfolioTransaction,
  getDemoUser,
} from "@/lib/portfolio-service";
import { executeTransactionSchema } from "@/lib/validations/portfolio";

export async function GET(request: Request) {
  try {
    const user = await getDemoUser();
    const { searchParams } = new URL(request.url);
    const portfolioId = searchParams.get("portfolioId") ?? undefined;
    const typeParam = searchParams.get("type")?.toUpperCase();
    const validTypes = new Set<string>(Object.values(TransactionType));
    const type =
      typeParam && validTypes.has(typeParam)
        ? (typeParam as TransactionType)
        : undefined;

    const rows = await prisma.transaction.findMany({
      where: {
        portfolio: { userId: user.id },
        ...(portfolioId ? { portfolioId } : {}),
        ...(type ? { type } : {}),
      },
      include: {
        portfolio: { select: { name: true, type: true } },
        asset: { select: { symbol: true, name: true, currency: true } },
      },
      orderBy: { executedAt: "desc" },
      take: 200,
    });

    const transactions = rows.map((tx) => ({
      id: tx.id,
      portfolioId: tx.portfolioId,
      portfolioName: tx.portfolio.name,
      portfolioType: tx.portfolio.type,
      assetId: tx.assetId,
      assetSymbol: tx.asset?.symbol ?? null,
      assetName: tx.asset?.name ?? null,
      assetCurrency: tx.asset?.currency ?? "THB",
      type: tx.type,
      quantity: roundTo(tx.quantity.toString(), 6),
      price: roundTo(tx.price.toString(), 4),
      exchangeRate: roundTo(tx.exchangeRate.toString(), 4),
      fee: roundTo(tx.fee.toString(), 2),
      totalAmount: roundTo(tx.totalAmount.toString(), 2),
      realizedPnl: tx.realizedPnl ? roundTo(tx.realizedPnl.toString(), 2) : null,
      notes: tx.notes,
      executedAt: tx.executedAt.toISOString(),
    }));

    return apiSuccess({ transactions });
  } catch (error) {
    console.error("GET /api/transactions error:", error);
    return apiError("Failed to load transactions.", 500, {
      code: "TRANSACTIONS_FETCH_ERROR",
    });
  }
}

export async function POST(request: Request) {
  try {
    const parsedBody = await parseJsonBody(request);
    if ("error" in parsedBody) return parsedBody.error;

    const validation = executeTransactionSchema.safeParse(parsedBody.data);
    if (!validation.success) {
      return apiError("Invalid transaction parameters.", 400, {
        code: "VALIDATION_ERROR",
        details: formatZodError(validation.error),
      });
    }

    const d = validation.data;
    const created = await executePortfolioTransaction({
      portfolioId: d.portfolioId,
      type: d.type as TransactionType,
      assetId: d.assetId,
      quantity: d.quantity,
      price: d.price,
      amountTHB: d.amountTHB,
      exchangeRate: d.exchangeRate,
      fee: d.fee,
      notes: d.notes,
      executedAt: d.executedAt ? new Date(d.executedAt) : undefined,
    });

    return apiSuccess(
      {
        id: created.id,
        type: created.type,
        totalAmount: roundTo(created.totalAmount.toString(), 2),
        realizedPnl: created.realizedPnl
          ? roundTo(created.realizedPnl.toString(), 2)
          : null,
      },
      201
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Transaction execution failed.";
    const isClientRuleError =
      /insufficient|not found|required|must be greater|cannot be negative|do not own/i.test(
        message
      );
    return apiError(message, isClientRuleError ? 400 : 500, {
      code: isClientRuleError ? "TRADE_VALIDATION_ERROR" : "TRANSACTION_ERROR",
    });
  }
}
