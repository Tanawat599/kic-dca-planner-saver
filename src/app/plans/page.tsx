import type { Metadata } from "next";
import { listInvestmentPlans } from "@/lib/plans-repository";
import { SavedPlansClient } from "@/components/plans/saved-plans-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saved Plans",
  description:
    "View, search, inspect, and manage your saved Dollar-Cost Averaging investment plans.",
};

export default async function SavedPlansPage() {
  const plans = await listInvestmentPlans({ sort: "newest" });
  return <SavedPlansClient initialPlans={plans} />;
}
