import { WatchlistClient } from "@/components/watchlist/watchlist-client";
import {
  listAssetsWithUserContext,
  listFavorites,
} from "@/lib/portfolio-service";

export const dynamic = "force-dynamic";

export default async function WatchlistPage() {
  const [favorites, { assets }] = await Promise.all([
    listFavorites(),
    listAssetsWithUserContext(),
  ]);

  return <WatchlistClient initialFavorites={favorites} allAssets={assets} />;
}
