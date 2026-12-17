import type { InvestmentPlan, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { calculateDca } from "@/lib/dca-calculator";
import type { CreatePlanSchemaOutput } from "@/lib/validations/dca";
import type { InvestmentPlanDTO, YearlyBreakdownItem } from "@/types/dca";

function parseYearlyBreakdown(value: Prisma.JsonValue): YearlyBreakdownItem[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const record = item as Record<string, unknown>;
    return {
      year: Number(record.year ?? 0),
      totalPrincipal: Number(record.totalPrincipal ?? 0),
      portfolioValue: Number(record.portfolioValue ?? 0),
      compoundProfit: Number(record.compoundProfit ?? 0),
    };
  });
}

export function serializePlan(plan: InvestmentPlan): InvestmentPlanDTO {
  return {
    id: plan.id,
    name: plan.name,
    description: plan.description,
    initialInvestment: plan.initialInvestment,
    monthlyInvestment: plan.monthlyInvestment,
    durationYears: plan.durationYears,
    annualReturnRate: plan.annualReturnRate,
    totalPrincipal: plan.totalPrincipal,
    compoundProfit: plan.compoundProfit,
    totalValue: plan.totalValue,
    yearlyBreakdown: parseYearlyBreakdown(plan.yearlyBreakdown),
    createdAt: plan.createdAt.toISOString(),
    updatedAt: plan.updatedAt.toISOString(),
  };
}

export interface ListPlansOptions {
  search?: string;
  sort?: "newest" | "oldest";
}

export async function listInvestmentPlans(
  options: ListPlansOptions = {}
): Promise<InvestmentPlanDTO[]> {
  const { search, sort = "newest" } = options;

  const where: Prisma.InvestmentPlanWhereInput = search?.trim()
    ? {
        name: {
          contains: search.trim(),
          mode: "insensitive",
        },
      }
    : {};

  const plans = await prisma.investmentPlan.findMany({
    where,
    orderBy: {
      createdAt: sort === "oldest" ? "asc" : "desc",
    },
  });

  return plans.map(serializePlan);
}

export async function getInvestmentPlanById(
  id: string
): Promise<InvestmentPlanDTO | null> {
  const plan = await prisma.investmentPlan.findUnique({
    where: { id },
  });
  return plan ? serializePlan(plan) : null;
}

/**
 * Always recalculates the DCA metrics on the backend from validated inputs
 * before persisting to ensure data integrity (client-sent totals are never trusted).
 */
export async function createInvestmentPlan(
  input: CreatePlanSchemaOutput
): Promise<InvestmentPlanDTO> {
  const calculation = calculateDca({
    initialInvestment: input.initialInvestment,
    monthlyInvestment: input.monthlyInvestment,
    durationYears: input.durationYears,
    annualReturnRate: input.annualReturnRate,
  });

  const plan = await prisma.investmentPlan.create({
    data: {
      name: input.name,
      description: input.description ?? null,
      initialInvestment: input.initialInvestment,
      monthlyInvestment: input.monthlyInvestment,
      durationYears: input.durationYears,
      annualReturnRate: input.annualReturnRate,
      totalPrincipal: calculation.totalPrincipal,
      compoundProfit: calculation.compoundProfit,
      totalValue: calculation.totalValue,
      yearlyBreakdown:
        calculation.yearlyBreakdown as unknown as Prisma.InputJsonValue,
    },
  });

  return serializePlan(plan);
}

export async function deleteInvestmentPlan(
  id: string
): Promise<InvestmentPlanDTO | null> {
  const existing = await prisma.investmentPlan.findUnique({
    where: { id },
  });
  if (!existing) {
    return null;
  }
  const deleted = await prisma.investmentPlan.delete({
    where: { id },
  });
  return serializePlan(deleted);
}

export interface DashboardOverviewStats {
  totalSavedPlans: number;
  totalPlannedInvestment: number;
  averageExpectedAnnualReturn: number | null;
  totalProjectedPortfolioValue: number;
  recentPlans: InvestmentPlanDTO[];
}

export async function getDashboardOverviewStats(): Promise<DashboardOverviewStats> {
  const plans = await prisma.investmentPlan.findMany({
    orderBy: { createdAt: "desc" },
  });

  const totalSavedPlans = plans.length;
  const totalPlannedInvestment = plans.reduce(
    (sum, plan) => sum + plan.totalPrincipal,
    0
  );
  const totalProjectedPortfolioValue = plans.reduce(
    (sum, plan) => sum + plan.totalValue,
    0
  );
  const averageExpectedAnnualReturn =
    totalSavedPlans > 0
      ? plans.reduce((sum, plan) => sum + plan.annualReturnRate, 0) /
        totalSavedPlans
      : null;

  return {
    totalSavedPlans,
    totalPlannedInvestment,
    averageExpectedAnnualReturn,
    totalProjectedPortfolioValue,
    recentPlans: plans.slice(0, 3).map(serializePlan),
  };
}
