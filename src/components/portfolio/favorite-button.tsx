"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  assetId: string;
  symbol: string;
  initialFavorite: boolean;
  onChange?: (isFavorite: boolean) => void;
  size?: "sm" | "md";
  showLabel?: boolean;
}

export function FavoriteButton({
  assetId,
  symbol,
  initialFavorite,
  onChange,
  size = "sm",
  showLabel = false,
}: FavoriteButtonProps) {
  const [override, setOverride] = React.useState<boolean | null>(null);
  const [busy, setBusy] = React.useState(false);
  const isFavorite = override ?? initialFavorite;

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;

    const next = !isFavorite;
    setOverride(next);
    setBusy(true);

    try {
      const res = next
        ? await fetch("/api/favorites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ assetId }),
          })
        : await fetch(`/api/favorites/${encodeURIComponent(assetId)}`, {
            method: "DELETE",
          });

      if (!res.ok) {
        throw new Error("Failed to update watchlist");
      }

      onChange?.(next);
      toast.success(
        next
          ? `Added ${symbol} to Watchlist`
          : `Removed ${symbol} from Watchlist`
      );
    } catch {
      setOverride(!next);
      toast.error("Could not update watchlist. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-label={
        isFavorite
          ? `Remove ${symbol} from favorites`
          : `Add ${symbol} to favorites`
      }
      title={isFavorite ? "Remove from Watchlist" : "Add to Watchlist"}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg border transition-colors disabled:opacity-60",
        showLabel
          ? "px-3 py-1.5 text-xs font-medium"
          : size === "sm"
            ? "h-8 w-8"
            : "h-9 w-9",
        isFavorite
          ? "border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400"
          : "border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground"
      )}
    >
      <Star
        className={cn(
          size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4",
          isFavorite && "fill-amber-400 text-amber-500"
        )}
      />
      {showLabel && <span>{isFavorite ? "Favorited" : "Add Favorite"}</span>}
    </button>
  );
}
