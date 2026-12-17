import Link from "next/link";
import { DashboardClient } from "@/components/portfolio/dashboard-client";
import { Button } from "@/components/ui/button";
import { getDashboardOverviewStats } from "@/lib/plans-repository";
import {
  getPortfolioDetail,
  listFavorites,
  listPortfoliosWithSummary,
} from "@/lib/portfolio-service";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const [portfolios, defaultPortfolio, favorites, planStats] =
    await Promise.all([
      listPortfoliosWithSummary(),
      getPortfolioDetail(undefined, "ALL"),
      listFavorites(),
      getDashboardOverviewStats(),
    ]);

  if (!defaultPortfolio) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-10 text-center">
        <h2 className="text-lg font-bold text-foreground">
          No portfolios found
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Run <code className="rounded bg-surface-muted px-1.5 py-0.5">pnpm db:seed</code>{" "}
          to load the demo portfolios, or create a new simulated portfolio.
        </p>
        <div className="mt-5">
          <Button asChild className="bg-violet-600 text-white hover:bg-violet-700">
            <Link href="/simulated">Create Simulated Portfolio</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <DashboardClient
      initialPortfolio={defaultPortfolio}
      portfolios={portfolios}
      initialFavorites={favorites}
      savedPlansCount={planStats.totalSavedPlans}
      savedPlansTotalProjected={planStats.totalProjectedPortfolioValue}
    />
  );
}
