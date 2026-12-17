import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookmarkCheck,
  Calculator,
  CalendarClock,
  Layers,
  Percent,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { getDashboardOverviewStats } from "@/lib/plans-repository";
import { formatDate, formatPercent, formatTHB } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DcaGrowthIllustration } from "@/components/overview/dca-growth-illustration";

export const dynamic = "force-dynamic";

const DCA_STEPS = [
  {
    step: "01",
    title: "Invest a fixed amount regularly",
    description:
      "Commit a consistent THB amount each month regardless of short-term market headlines or price swings.",
    icon: CalendarClock,
  },
  {
    step: "02",
    title: "Accumulate assets over time",
    description:
      "Your fixed contribution automatically purchases more units when prices dip and fewer when prices rise.",
    icon: Layers,
  },
  {
    step: "03",
    title: "Benefit from potential compound growth",
    description:
      "Reinvested returns generate returns of their own, helping disciplined contributions snowball over decades.",
    icon: TrendingUp,
  },
];

export default async function OverviewPage() {
  const stats = await getDashboardOverviewStats();

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="rounded-2xl border border-[#0B1F3A] bg-[#0B1F3A] p-6 text-white shadow-sm sm:p-8 lg:p-10 dark:border-[#1E3A5F] dark:bg-[#0D1B33]">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-slate-200">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              Kasetsart Investment Club — Recruitment 2027
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Build Your Wealth, One Month at a Time.
            </h2>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Plan your investments, visualize compound growth, and stay
              consistent with Dollar-Cost Averaging.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild size="lg" variant="secondary">
                <Link href="/calculator">
                  Start Planning
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/25 bg-white/5 text-white hover:bg-white/15 hover:text-white"
              >
                <Link href="/plans">View Saved Plans</Link>
              </Button>
            </div>
          </div>

          {/* Right side quick projection highlight box */}
          <div className="w-full max-w-xs shrink-0 rounded-xl border border-white/15 bg-white/5 p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
              Combined Projected Value
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-white">
              {formatTHB(stats.totalProjectedPortfolioValue)}
            </p>
            <p className="mt-1.5 text-xs text-slate-300">
              Hypothetical projection across{" "}
              <span className="font-semibold text-white">
                {stats.totalSavedPlans}
              </span>{" "}
              saved {stats.totalSavedPlans === 1 ? "plan" : "plans"} (not actual
              portfolio holdings).
            </p>
          </div>
        </div>
      </section>

      {/* Quick Statistics (3 Summary Cards) */}
      <section aria-labelledby="quick-stats-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3
            id="quick-stats-heading"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            Planned Portfolio Snapshot
          </h3>
          <span className="text-xs text-muted-foreground">
            Derived from saved plan assumptions — represents planned figures,
            not actual realized performance.
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* Card 1: Total Saved Plans */}
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Total Saved Plans
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB]">
                  <BookmarkCheck className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {stats.totalSavedPlans}
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {stats.totalSavedPlans === 0
                  ? "No saved plans yet — calculate and save your first"
                  : "Stored DCA strategies ready for comparison"}
              </p>
            </CardContent>
          </Card>

          {/* Card 2: Total Planned Investment */}
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Total Planned Investment
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B1F3A]/10 text-[#0B1F3A] dark:bg-white/10 dark:text-white">
                  <Wallet className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums text-foreground">
                {formatTHB(stats.totalPlannedInvestment)}
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Planned cumulative principal across saved plans
              </p>
            </CardContent>
          </Card>

          {/* Card 3: Average Expected Annual Return */}
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Avg. Expected Annual Return
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#10B981]/10 text-[#059669] dark:text-[#34D399]">
                  <Percent className="h-4 w-4" />
                </div>
              </div>
              <p
                className={`mt-3 text-2xl font-bold tracking-tight tabular-nums ${
                  stats.averageExpectedAnnualReturn === null
                    ? "text-muted-foreground"
                    : stats.averageExpectedAnnualReturn < 0
                      ? "text-[#DC2626] dark:text-[#F87171]"
                      : "text-[#059669] dark:text-[#34D399]"
                }`}
              >
                {stats.averageExpectedAnnualReturn === null
                  ? "—"
                  : formatPercent(stats.averageExpectedAnnualReturn)}
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Mean assumed return rate (hypothetical, not guaranteed)
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* How DCA Works + Visual Illustration */}
      <section aria-labelledby="how-dca-works-heading">
        <Card>
          <CardHeader className="border-b border-border pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle id="how-dca-works-heading">How DCA Works</CardTitle>
                <CardDescription className="mt-1">
                  A disciplined, repeatable framework for long-term wealth
                  accumulation
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/about">
                  Learn More About DCA
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </CardHeader>

          <CardContent className="grid gap-6 p-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-6">
              {DCA_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="flex items-start gap-4 rounded-xl border border-border bg-surface-muted/30 p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-white dark:bg-[#2563EB]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                          STEP {item.step}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-foreground">
                        {item.title}
                      </h4>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-6">
              <DcaGrowthIllustration />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Recent Saved Plans */}
      <section aria-labelledby="recent-plans-heading">
        <Card>
          <CardHeader className="border-b border-border pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle id="recent-plans-heading">
                  Recent Saved Plans
                </CardTitle>
                <CardDescription className="mt-1">
                  Quick access to your most recently stored investment
                  projections
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/plans">View All Plans</Link>
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-6">
            {stats.recentPlans.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-muted text-muted-foreground">
                  <Calculator className="h-6 w-6" />
                </div>
                <h4 className="mt-3 text-sm font-semibold text-foreground">
                  No Saved Plans Yet
                </h4>
                <p className="mt-1 max-w-md text-xs text-muted-foreground">
                  Try modeling a ฿5,000 monthly investment in the DCA Calculator
                  and save it to see your planned portfolio metrics here.
                </p>
                <Button asChild size="sm" variant="secondary" className="mt-4">
                  <Link href="/calculator">Open DCA Calculator</Link>
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {stats.recentPlans.map((plan) => (
                  <Link
                    key={plan.id}
                    href={`/plans/${plan.id}`}
                    className="flex flex-col justify-between gap-3 py-3.5 transition-colors first:pt-0 last:pb-0 hover:bg-surface-muted/40 sm:flex-row sm:items-center sm:px-2 sm:rounded-lg"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {plan.name}
                        </p>
                        <Badge
                          variant={
                            plan.annualReturnRate < 0 ? "negative" : "positive"
                          }
                          className="tabular-nums"
                        >
                          {formatPercent(plan.annualReturnRate)} / yr
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {formatTHB(plan.monthlyInvestment)}/mo ·{" "}
                        {plan.durationYears} yrs · Saved{" "}
                        {formatDate(plan.createdAt)}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-sm font-bold tabular-nums text-foreground">
                        {formatTHB(plan.totalValue)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Projected Value
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
