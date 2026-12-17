import { notFound } from "next/navigation";
import { AssetDetailClient } from "@/components/markets/asset-detail-client";
import { getAssetDetail } from "@/lib/portfolio-service";

export const dynamic = "force-dynamic";

export default async function AssetDetailPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  const detail = await getAssetDetail(symbol, "1Y");
  if (!detail) {
    notFound();
  }

  return <AssetDetailClient initialDetail={detail} />;
}
