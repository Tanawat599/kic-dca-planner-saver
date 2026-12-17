"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BookmarkPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type {
  ApiResponse,
  DcaCalculationInput,
  DcaCalculationResult,
  InvestmentPlanDTO,
} from "@/types/dca";
import { formatPercent, formatTHB } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const saveFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please enter a plan name")
    .max(100, "Plan name must be 100 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer")
    .optional(),
});

type SaveFormValues = z.infer<typeof saveFormSchema>;

interface SavePlanDialogProps {
  inputs: DcaCalculationInput;
  result: DcaCalculationResult;
}

export function SavePlanDialog({ inputs, result }: SavePlanDialogProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const form = useForm<SaveFormValues>({
    resolver: zodResolver(saveFormSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const onSubmit = async (values: SaveFormValues) => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          description: values.description || undefined,
          initialInvestment: inputs.initialInvestment,
          monthlyInvestment: inputs.monthlyInvestment,
          durationYears: inputs.durationYears,
          annualReturnRate: inputs.annualReturnRate,
        }),
      });

      const payload: ApiResponse<InvestmentPlanDTO> = await response.json();

      if (!response.ok || !payload.success) {
        const errorMessage = !payload.success
          ? payload.error.message
          : "Unable to save investment plan.";
        toast.error(errorMessage);
        return;
      }

      toast.success(`Saved "${payload.data.name}"`, {
        description: `Projected value: ${formatTHB(payload.data.totalValue)}`,
        action: {
          label: "View Plan",
          onClick: () => router.push(`/plans/${payload.data.id}`),
        },
      });

      form.reset();
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Network error while saving plan. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="accent" size="default">
          <BookmarkPlus className="h-4 w-4" />
          Save Plan
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save Investment Plan</DialogTitle>
          <DialogDescription>
            Store this DCA calculation and its yearly breakdown in your saved
            plans for future reference.
          </DialogDescription>
        </DialogHeader>

        {/* Compact Summary Preview */}
        <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-border bg-surface-muted/60 p-3.5 text-xs">
          <div>
            <p className="text-muted-foreground">Monthly Investment</p>
            <p className="mt-0.5 font-semibold tabular-nums text-foreground">
              {formatTHB(inputs.monthlyInvestment)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Duration &amp; Return</p>
            <p className="mt-0.5 font-semibold tabular-nums text-foreground">
              {inputs.durationYears} yrs @{" "}
              {formatPercent(inputs.annualReturnRate)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Total Principal</p>
            <p className="mt-0.5 font-semibold tabular-nums text-foreground">
              {formatTHB(result.totalPrincipal)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Projected Value</p>
            <p className="mt-0.5 font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
              {formatTHB(result.totalValue)}
            </p>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="plan-name">
              Plan Name <span className="text-[#DC2626]">*</span>
            </Label>
            <Input
              id="plan-name"
              placeholder="e.g., S&P 500 Retirement Fund"
              disabled={isSaving}
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-[#DC2626]">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="plan-description">
              Description{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (Optional)
              </span>
            </Label>
            <Textarea
              id="plan-description"
              placeholder="Notes on asset allocation, target goal, or risk profile..."
              disabled={isSaving}
              {...form.register("description")}
            />
            {form.formState.errors.description && (
              <p className="text-xs text-[#DC2626]">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Investment Plan"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
