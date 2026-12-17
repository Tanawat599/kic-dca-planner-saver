"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  BookmarkX,
  Calendar,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import type { ApiResponse, InvestmentPlanDTO } from "@/types/dca";
import { formatDate, formatPercent, formatTHB } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DeletePlanButton } from "@/components/plans/delete-plan-button";

interface SavedPlansClientProps {
  initialPlans: InvestmentPlanDTO[];
}

export function SavedPlansClient({ initialPlans }: SavedPlansClientProps) {
  const router = useRouter();
  const [plans, setPlans] = React.useState<InvestmentPlanDTO[]>(initialPlans);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">("newest");
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const isFirstRender = React.useRef(true);

  const fetchPlans = React.useCallback(
    async (query: string, sort: "newest" | "oldest") => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("search", query.trim());
        params.set("sort", sort);

        const response = await fetch(`/api/plans?${params.toString()}`, {
          cache: "no-store",
        });
        const payload: ApiResponse<InvestmentPlanDTO[]> = await response.json();

        if (!response.ok || !payload.success) {
          setErrorMessage(
            !payload.success
              ? payload.error.message
              : "Unable to load saved investment plans."
          );
          return;
        }

        setPlans(payload.data);
      } catch {
        setErrorMessage(
          "Could not connect to the server to load saved plans."
        );
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      fetchPlans(searchQuery, sortOrder);
    }, 220);

    return () => window.clearTimeout(timer);
  }, [searchQuery, sortOrder, fetchPlans]);

  const handleDeleted = (deletedId: string) => {
    setPlans((prev) => prev.filter((plan) => plan.id !== deletedId));
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Toolbar: Search, Sort, New Plan */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search saved plans by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              aria-label="Search saved plans by name"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
              <Select
                value={sortOrder}
                onValueChange={(value) =>
                  setSortOrder(value as "newest" | "oldest")
                }
              >
                <SelectTrigger className="w-[155px]" aria-label="Sort plans">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button asChild variant="default">
              <Link href="/calculator">
                <Plus className="h-4 w-4" />
                Create Plan
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error State */}
      {errorMessage ? (
        <Card className="border-[#DC2626]/30">
          <CardContent className="flex flex-col items-center justify-center p-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#DC2626]/10 text-[#DC2626]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-foreground">
              Failed to Load Saved Plans
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              {errorMessage}
            </p>
            <Button
              variant="outline"
              className="mt-5"
              onClick={() => fetchPlans(searchQuery, sortOrder)}
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : plans.length === 0 ? (
        /* Empty State */
        <Card>
          <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-muted-foreground">
              <BookmarkX className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-foreground">
              {searchQuery.trim()
                ? "No Matching Plans Found"
                : "No Saved Investment Plans Yet"}
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              {searchQuery.trim()
                ? `No saved plans matched "${searchQuery.trim()}". Try another search term or clear your filter.`
                : "Run a Dollar-Cost Averaging projection in the calculator and save your plan to track and compare goals over time."}
            </p>
            <div className="mt-6 flex items-center gap-3">
              {searchQuery.trim() ? (
                <Button
                  variant="outline"
                  onClick={() => setSearchQuery("")}
                >
                  Clear Search
                </Button>
              ) : (
                <Button asChild variant="secondary">
                  <Link href="/calculator">
                    <Plus className="h-4 w-4" />
                    Start Your First Plan
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        /* Plan Cards Grid */
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Showing <strong className="text-foreground">{plans.length}</strong>{" "}
              saved {plans.length === 1 ? "plan" : "plans"}
            </span>
            <span>All values shown are projected estimates (THB)</span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {plans.map((plan) => {
              const isNegative = plan.compoundProfit < 0;
              const isPositive = plan.compoundProfit > 0;
              return (
                <Card
                  key={plan.id}
                  className="group transition-all hover:border-[#2563EB]/45 hover:shadow-sm"
                >
                  <CardContent className="flex h-full flex-col justify-between p-5">
                    <div>
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/plans/${plan.id}`}
                            className="inline-flex items-center gap-1.5 text-base font-semibold text-foreground transition-colors hover:text-[#2563EB]"
                          >
                            <span className="truncate">{plan.name}</span>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#2563EB]" />
                          </Link>
                          {plan.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                              {plan.description}
                            </p>
                          )}
                        </div>

                        <DeletePlanButton
                          planId={plan.id}
                          planName={plan.name}
                          onDeleted={() => handleDeleted(plan.id)}
                        />
                      </div>

                      {/* Projected Value Highlight */}
                      <div className="mt-4 rounded-lg border border-border bg-surface-muted/50 p-3.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            Projected Portfolio Value
                          </span>
                          <Badge
                            variant={
                              isNegative
                                ? "negative"
                                : isPositive
                                  ? "positive"
                                  : "outline"
                            }
                            className="tabular-nums"
                          >
                            {plan.annualReturnRate >= 0 ? "+" : ""}
                            {formatPercent(plan.annualReturnRate)} / yr
                          </Badge>
                        </div>
                        <p className="mt-1 text-xl font-bold tracking-tight tabular-nums text-foreground">
                          {formatTHB(plan.totalValue)}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                          <span>
                            Principal:{" "}
                            <strong className="font-medium text-foreground">
                              {formatTHB(plan.totalPrincipal)}
                            </strong>
                          </span>
                          <span
                            className={
                              isNegative
                                ? "font-medium text-[#DC2626] dark:text-[#F87171]"
                                : isPositive
                                  ? "font-medium text-[#059669] dark:text-[#34D399]"
                                  : "font-medium text-muted-foreground"
                            }
                          >
                            {isPositive ? "+" : ""}
                            {formatTHB(plan.compoundProfit)}
                          </span>
                        </div>
                      </div>

                      {/* Parameters Grid */}
                      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-muted-foreground">Monthly</p>
                          <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                            {formatTHB(plan.monthlyInvestment)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Initial</p>
                          <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                            {formatTHB(plan.initialInvestment)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Duration</p>
                          <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                            {plan.durationYears}{" "}
                            {plan.durationYears === 1 ? "Year" : "Years"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5 text-xs">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5" />
                        Saved {formatDate(plan.createdAt)}
                      </span>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/plans/${plan.id}`}>View Details</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
