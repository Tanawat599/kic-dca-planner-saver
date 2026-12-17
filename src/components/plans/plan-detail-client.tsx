"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Coins,
  Percent,
  Wallet,
} from "lucide-react";
import type { InvestmentPlanDTO } from "@/types/dca";
import { formatDateTime, formatPercent, formatTHB } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ResultsPanel } from "@/components/dca/results-panel";
import { DeletePlanButton } from "@/components/plans/delete-plan-button";

interface PlanDetailClientProps {
  plan: InvestmentPlanDTO;
}

export function PlanDetailClient({ plan }: PlanDetailClientProps) {
  const router = useRouter();

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/plans">
            <ArrowLeft className="h-4 w-4" />
            Back to Saved Plans
          </Link>
        </Button>

        <DeletePlanButton
          planId={plan.id}
          planName={plan.name}
          variant="full"
          onDeleted={() => {
            router.push("/plans");
            router.refresh();
          }}
        />
      </div>

      {/* Plan Header & Complete Inputs */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {plan.name}
                </h2>
                <Badge variant="blue">Saved Plan</Badge>
              </div>
              {plan.description && (
                <p className="max-w-2xl text-sm text-muted-foreground">
                  {plan.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted/60 px-3 py-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              <span>Created {formatDateTime(plan.createdAt)}</span>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Wallet className="h-3.5 w-3.5 text-[#2563EB]" />
                Initial Investment
              </div>
              <p className="mt-1.5 text-base font-semibold tabular-nums text-foreground">
                {formatTHB(plan.initialInvestment)}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Coins className="h-3.5 w-3.5 text-[#2563EB]" />
                Monthly Investment
              </div>
              <p className="mt-1.5 text-base font-semibold tabular-nums text-foreground">
                {formatTHB(plan.monthlyInvestment)}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                Investment Duration
              </div>
              <p className="mt-1.5 text-base font-semibold tabular-nums text-foreground">
                {plan.durationYears}{" "}
                {plan.durationYears === 1 ? "Year" : "Years"} (
                {plan.durationYears * 12} months)
              </p>
            </div>

            <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Percent className="h-3.5 w-3.5 text-[#2563EB]" />
                Expected Annual Return
              </div>
              <p className="mt-1.5 text-base font-semibold tabular-nums text-foreground">
                {formatPercent(plan.annualReturnRate, plan.annualReturnRate > 0)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Full Results Panel: Metric Cards + Chart + Yearly Table */}
      <ResultsPanel
        result={{
          totalPrincipal: plan.totalPrincipal,
          compoundProfit: plan.compoundProfit,
          totalValue: plan.totalValue,
          yearlyBreakdown: plan.yearlyBreakdown,
        }}
        initialInvestment={plan.initialInvestment}
      />
    </div>
  );
}
