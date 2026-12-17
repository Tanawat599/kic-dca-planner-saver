import { TransactionsClient } from "@/components/transactions/transactions-client";
import { roundTo } from "@/lib/finance";
import {
  getDemoUser,
  listPortfoliosWithSummary,
} from "@/lib/portfolio-service";
import { prisma } from "@/lib/prisma";
import type { TransactionDTO } from "@/types/portfolio";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const user = await getDemoUser();
  const [portfolios, rows] = await Promise.all([
    listPortfoliosWithSummary(),
    prisma.transaction.findMany({
      where: { portfolio: { userId: user.id } },
      include: {
        portfolio: { select: { name: true, type: true } },
        asset: { select: { symbol: true, name: true, currency: true } },
      },
      orderBy: { executedAt: "desc" },
      take: 200,
    }),
  ]);

  const transactions: TransactionDTO[] = rows.map((tx) => ({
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

  return (
    <TransactionsClient
      initialTransactions={transactions}
      portfolios={portfolios}
    />
  );
}
