import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getInvestmentPlanById } from "@/lib/plans-repository";
import { PlanDetailClient } from "@/components/plans/plan-detail-client";

export const dynamic = "force-dynamic";

interface PlanDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PlanDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const plan = await getInvestmentPlanById(id);
  if (!plan) {
    return { title: "Plan Not Found" };
  }
  return {
    title: plan.name,
    description:
      plan.description ??
      `Detailed DCA projection for ${plan.name} over ${plan.durationYears} years.`,
  };
}

export default async function PlanDetailPage({ params }: PlanDetailPageProps) {
  const { id } = await params;
  const plan = await getInvestmentPlanById(id);

  if (!plan) {
    notFound();
  }

  return <PlanDetailClient plan={plan} />;
}
