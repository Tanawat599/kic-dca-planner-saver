import { PortfolioHoldingsClient } from "@/components/portfolio/portfolio-holdings-client";
import {
  getPortfolioDetail,
  listPortfoliosWithSummary,
} from "@/lib/portfolio-service";

export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
  const [portfolios, defaultPortfolio] = await Promise.all([
    listPortfoliosWithSummary(),
    getPortfolioDetail(undefined, "ALL"),
  ]);

  if (!defaultPortfolio) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted-foreground">
        No portfolio data available. Seed the database or create a simulated portfolio.
      </div>
    );
  }

  return (
    <PortfolioHoldingsClient
      initialPortfolio={defaultPortfolio}
      portfolios={portfolios}
    />
  );
}
