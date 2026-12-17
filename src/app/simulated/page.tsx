import { PortfolioType } from "@prisma/client";
import { SimulatedPortfolioClient } from "@/components/simulated/simulated-portfolio-client";
import {
  getPortfolioDetail,
  listAssetsWithUserContext,
  listPortfoliosWithSummary,
} from "@/lib/portfolio-service";

export const dynamic = "force-dynamic";

export default async function SimulatedPortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ assetId?: string }>;
}) {
  const { assetId } = await searchParams;
  const [simPortfolios, { assets, usdThbRate }] = await Promise.all([
    listPortfoliosWithSummary({ type: PortfolioType.SIMULATED }),
    listAssetsWithUserContext(),
  ]);

  const initialDetail = simPortfolios[0]
    ? await getPortfolioDetail(simPortfolios[0].id, "ALL")
    : null;

  return (
    <SimulatedPortfolioClient
      initialPortfolios={simPortfolios}
      initialDetail={initialDetail}
      assets={assets}
      usdThbRate={usdThbRate}
      preselectedAssetId={assetId}
    />
  );
}
