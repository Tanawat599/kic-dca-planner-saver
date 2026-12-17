-- CreateTable
CREATE TABLE "InvestmentPlan" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "initialInvestment" DOUBLE PRECISION NOT NULL,
    "monthlyInvestment" DOUBLE PRECISION NOT NULL,
    "durationYears" INTEGER NOT NULL,
    "annualReturnRate" DOUBLE PRECISION NOT NULL,
    "totalPrincipal" DOUBLE PRECISION NOT NULL,
    "compoundProfit" DOUBLE PRECISION NOT NULL,
    "totalValue" DOUBLE PRECISION NOT NULL,
    "yearlyBreakdown" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvestmentPlan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InvestmentPlan_createdAt_idx" ON "InvestmentPlan"("createdAt");
