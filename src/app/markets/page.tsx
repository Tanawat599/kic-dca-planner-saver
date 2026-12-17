import { MarketExplorerClient } from "@/components/markets/market-explorer-client";
import { listAssetsWithUserContext } from "@/lib/portfolio-service";

export const dynamic = "force-dynamic";

export default async function MarketsPage() {
  const { assets, usdThbRate } = await listAssetsWithUserContext();

  return (
    <MarketExplorerClient initialAssets={assets} usdThbRate={usdThbRate} />
  );
}
