import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CalendarCheck2,
  Clock,
  Layers,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { calculateDca } from "@/lib/dca-calculator";
import { formatTHB } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About DCA",
  description:
    "Learn how Dollar-Cost Averaging works, why consistent investing matters, and how monthly compounding grows wealth over time.",
};

const UNIT_EXAMPLE_MONTHS = [
  { month: "Month 1", contribution: 5000, unitPrice: 100, units: 50.0 },
  { month: "Month 2", contribution: 5000, unitPrice: 80, units: 62.5 },
  { month: "Month 3", contribution: 5000, unitPrice: 125, units: 40.0 },
  { month: "Month 4", contribution: 5000, unitPrice: 100, units: 50.0 },
];

const BENEFITS = [
  {
    title: "Removes Market-Timing Stress",
    description:
      "You invest on a predetermined schedule instead of guessing short-term tops and bottoms.",
    icon: Brain,
  },
  {
    title: "Builds Financial Discipline",
    description:
      "Automating monthly contributions turns saving and investing into a repeatable habit.",
    icon: CalendarCheck2,
  },
  {
    title: "Smooths Average Purchase Cost",
    description:
      "Fixed contributions automatically buy more units during market pullbacks and fewer during rallies.",
    icon: ShieldCheck,
  },
  {
    title: "Accessible Starting Point",
    description:
      "You do not need a large lump sum to begin — consistent smaller contributions compound meaningfully over time.",
    icon: Layers,
  },
];

export default function AboutDcaPage() {
  const horizons = [5, 10, 20, 30];
  const examples = horizons.map((years) => ({
    years,
    ...calculateDca({
      initialInvestment: 0,
      monthlyInvestment: 5000,
      durationYears: years,
      annualReturnRate: 8,
    }),
  }));

  const totalUnits = UNIT_EXAMPLE_MONTHS.reduce((sum, m) => sum + m.units, 0);
  const totalSpent = UNIT_EXAMPLE_MONTHS.reduce(
    (sum, m) => sum + m.contribution,
    0
  );
  const avgMarketPrice =
    UNIT_EXAMPLE_MONTHS.reduce((sum, m) => sum + m.unitPrice, 0) /
    UNIT_EXAMPLE_MONTHS.length;
  const effectiveAvgCost = totalSpent / totalUnits;

  return (
    <div className="space-y-8">
      {/* Intro Banner */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <Badge variant="blue">Educational Guide</Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              What is Dollar-Cost Averaging (DCA)?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              <strong className="font-semibold text-foreground">
                Dollar-Cost Averaging (DCA)
              </strong>{" "}
              is an investment strategy in which you invest a fixed amount of
              money at regular intervals—such as every month—regardless of the
              asset&apos;s current market price. Over time, DCA helps reduce the
              impact of short-term volatility and fosters disciplined,
              long-term investing.
            </p>
          </div>
          <Button asChild size="lg" variant="secondary" className="shrink-0">
            <Link href="/calculator">
              Try the DCA Calculator
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* How DCA Works: Visual Cost-Averaging Diagram */}
      <Card>
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>How Does DCA Work in Practice?</CardTitle>
          <CardDescription>
            Investing a fixed ฿5,000 every month across fluctuating prices
            automatically purchases more units when prices drop.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {UNIT_EXAMPLE_MONTHS.map((item) => {
              const barPct = Math.round((item.units / 70) * 100);
              return (
                <div
                  key={item.month}
                  className="rounded-xl border border-border bg-surface-muted/40 p-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">
                      {item.month}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {formatTHB(item.contribution)}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Unit Price</span>
                      <span className="font-medium tabular-nums text-foreground">
                        ฿{item.unitPrice.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Units Bought
                      </span>
                      <span className="font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                        {item.units.toFixed(1)} units
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-[#2563EB]"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 rounded-xl border border-[#10B981]/25 bg-[#10B981]/5 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Total Invested</p>
              <p className="mt-1 text-base font-bold tabular-nums text-foreground">
                {formatTHB(totalSpent)} ({totalUnits.toFixed(1)} units)
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Simple Average Market Price
              </p>
              <p className="mt-1 text-base font-bold tabular-nums text-foreground">
                ฿{avgMarketPrice.toFixed(2)} / unit
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Your Effective Average Cost
              </p>
              <p className="mt-1 text-base font-bold tabular-nums text-[#059669] dark:text-[#34D399]">
                ฿{effectiveAvgCost.toFixed(2)} / unit
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Benefits of Consistent Investing */}
      <section className="space-y-3">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-foreground">
            Benefits of Consistent Investing
          </h3>
          <p className="text-xs text-muted-foreground">
            Why long-term investors rely on structured monthly contributions
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {BENEFITS.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <Card key={benefit.title}>
                <CardContent className="flex items-start gap-4 p-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-white dark:bg-[#2563EB]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">
                      {benefit.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {benefit.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How Compound Growth Works + Concrete Monthly Example */}
      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#10B981]" />
            <CardTitle>
              How Compound Growth Works — Example of Monthly Investing
            </CardTitle>
          </div>
          <CardDescription>
            Hypothetical scenario: Investing{" "}
            <strong className="text-foreground">฿5,000 per month</strong> (฿0
            initial) at an assumed{" "}
            <strong className="text-foreground">8.00% annual return</strong>{" "}
            compounded monthly.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 p-6">
          <div className="space-y-4">
            {examples.map((item) => {
              const principalPct =
                item.totalValue > 0
                  ? (item.totalPrincipal / item.totalValue) * 100
                  : 100;
              const profitPct = 100 - principalPct;

              return (
                <div
                  key={item.years}
                  className="rounded-xl border border-border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[#2563EB]" />
                      <span className="text-sm font-semibold text-foreground">
                        {item.years} Years ({item.years * 12} months)
                      </span>
                    </div>
                    <span className="text-base font-bold tabular-nums text-foreground">
                      {formatTHB(item.totalValue)}
                    </span>
                  </div>

                  <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="bg-[#0B1F3A] dark:bg-[#64748B]"
                      style={{ width: `${principalPct}%` }}
                    />
                    <div
                      className="bg-[#10B981]"
                      style={{ width: `${profitPct}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="text-muted-foreground">
                      Total Principal:{" "}
                      <strong className="font-medium text-foreground">
                        {formatTHB(item.totalPrincipal)}
                      </strong>{" "}
                      ({principalPct.toFixed(1)}%)
                    </span>
                    <span className="font-medium text-[#059669] dark:text-[#34D399]">
                      Compound Profit: +{formatTHB(item.compoundProfit)} (
                      {profitPct.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Methodology box */}
          <div className="rounded-xl border border-border bg-surface-muted/50 p-4 text-xs leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">
              Calculation Methodology Used in This Application
            </p>
            <p className="mt-1">
              Expected annual return <code className="font-mono text-foreground">r</code> is
              converted into an effective monthly return rate{" "}
              <code className="font-mono text-foreground">
                i = (1 + r)^(1/12) - 1
              </code>
              . Initial lump sums compound from Month 1, while fixed monthly
              contributions are added at the end of each month:{" "}
              <code className="font-mono text-foreground">
                FV = P(1 + i)^n + C[((1 + i)^n - 1) / i]
              </code>
              . Notice how in Year 30 above, compound profit accounts for more
              than 70% of the final projected portfolio value.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Financial Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 text-xs leading-relaxed text-muted-foreground">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            Important Disclaimer
          </p>
          <p>
            All figures, charts, and examples provided by DCA Planner &amp;
            Saver are hypothetical projections intended solely for educational
            and financial planning purposes. Investing involves risk, including
            the possible loss of principal. Actual investment returns vary with
            market conditions, fees, inflation, and taxes, and past performance
            does not guarantee future results. Dollar-Cost Averaging does not
            guarantee a profit or protect against losses in declining markets.
          </p>
        </div>
      </div>
    </div>
  );
}
