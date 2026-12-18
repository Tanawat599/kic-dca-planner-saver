"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-border bg-surface p-8 text-center shadow-xs">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h2 className="mt-4 text-base font-bold text-foreground">
        Unable to load this view
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        {error.message || "A temporary server or database error occurred."}
      </p>
      <div className="mt-5 flex justify-center">
        <Button
          size="sm"
          onClick={() => reset()}
          className="bg-violet-600 text-white hover:bg-violet-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try Again
        </Button>
      </div>
    </div>
  );
}
