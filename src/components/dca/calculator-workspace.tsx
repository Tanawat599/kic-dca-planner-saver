"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  Calculator,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import type {
  ApiResponse,
  DcaCalculationInput,
  DcaCalculationResult,
} from "@/types/dca";
import {
  MAX_ANNUAL_RETURN_RATE,
  MAX_DURATION_YEARS,
  MAX_INITIAL_INVESTMENT,
  MAX_MONTHLY_INVESTMENT,
  MIN_ANNUAL_RETURN_RATE,
} from "@/lib/validations/dca";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ResultsPanel } from "@/components/dca/results-panel";
import { SavePlanDialog } from "@/components/dca/save-plan-dialog";

const DURATION_PRESETS = [5, 10, 15, 20, 30] as const;

const calculatorFormSchema = z.object({
  initialInvestment: z
    .string()
    .trim()
    .refine((val) => val === "" || !Number.isNaN(Number(val)), {
      message: "Initial investment must be a valid number",
    })
    .refine((val) => val === "" || Number(val) >= 0, {
      message: "Initial investment cannot be negative",
    })
    .refine((val) => val === "" || Number(val) <= MAX_INITIAL_INVESTMENT, {
      message: `Initial investment cannot exceed ${MAX_INITIAL_INVESTMENT.toLocaleString()} THB`,
    }),
  monthlyInvestment: z
    .string()
    .trim()
    .min(1, "Monthly investment is required")
    .refine((val) => !Number.isNaN(Number(val)), {
      message: "Monthly investment must be a valid number",
    })
    .refine((val) => Number(val) > 0, {
      message: "Monthly investment must be greater than 0",
    })
    .refine((val) => Number(val) <= MAX_MONTHLY_INVESTMENT, {
      message: `Monthly investment cannot exceed ${MAX_MONTHLY_INVESTMENT.toLocaleString()} THB`,
    }),
  durationYears: z
    .string()
    .trim()
    .min(1, "Investment duration is required")
    .refine((val) => !Number.isNaN(Number(val)), {
      message: "Investment duration must be a valid number",
    })
    .refine((val) => Number.isInteger(Number(val)), {
      message: "Investment duration must be a whole number of years",
    })
    .refine((val) => Number(val) >= 1, {
      message: "Investment duration must be at least 1 year",
    })
    .refine((val) => Number(val) <= MAX_DURATION_YEARS, {
      message: `Investment duration cannot exceed ${MAX_DURATION_YEARS} years`,
    }),
  annualReturnRate: z
    .string()
    .trim()
    .min(1, "Expected annual return is required")
    .refine((val) => !Number.isNaN(Number(val)), {
      message: "Expected annual return must be a valid number",
    })
    .refine((val) => Number(val) >= MIN_ANNUAL_RETURN_RATE, {
      message: `Expected annual return must be at least ${MIN_ANNUAL_RETURN_RATE}%`,
    })
    .refine((val) => Number(val) <= MAX_ANNUAL_RETURN_RATE, {
      message: `Expected annual return cannot exceed ${MAX_ANNUAL_RETURN_RATE}%`,
    }),
});

type CalculatorFormValues = z.infer<typeof calculatorFormSchema>;

const DEFAULT_VALUES: CalculatorFormValues = {
  initialInvestment: "0",
  monthlyInvestment: "5000",
  durationYears: "10",
  annualReturnRate: "8",
};

function toPayload(values: CalculatorFormValues): DcaCalculationInput {
  return {
    initialInvestment:
      values.initialInvestment === "" ? 0 : Number(values.initialInvestment),
    monthlyInvestment: Number(values.monthlyInvestment),
    durationYears: Number(values.durationYears),
    annualReturnRate: Number(values.annualReturnRate),
  };
}

interface CalculatorWorkspaceProps {
  initialInputs: DcaCalculationInput;
  initialResult: DcaCalculationResult;
}

export function CalculatorWorkspace({
  initialInputs,
  initialResult,
}: CalculatorWorkspaceProps) {
  const [result, setResult] = React.useState<DcaCalculationResult | null>(
    initialResult
  );
  const [lastInputs, setLastInputs] =
    React.useState<DcaCalculationInput | null>(initialInputs);
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const form = useForm<CalculatorFormValues>({
    resolver: zodResolver(calculatorFormSchema),
    defaultValues: DEFAULT_VALUES,
    mode: "onBlur",
  });

  const watchedDuration = useWatch({
    control: form.control,
    name: "durationYears",
  });

  const runCalculation = React.useCallback(
    async (payload: DcaCalculationInput, notify = false) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const response = await fetch("/api/calculate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data: ApiResponse<DcaCalculationResult> = await response.json();

        if (!response.ok || !data.success) {
          const message = !data.success
            ? data.error.message
            : "Calculation failed. Please verify your inputs.";
          setErrorMessage(message);
          if (notify) toast.error(message);
          return;
        }

        setResult(data.data);
        setLastInputs(payload);
        if (notify) {
          toast.success("Investment projection updated.");
        }
      } catch {
        const message =
          "Could not reach the calculation server. Please check your connection and retry.";
        setErrorMessage(message);
        if (notify) toast.error(message);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const onSubmit = async (values: CalculatorFormValues) => {
    await runCalculation(toPayload(values), true);
  };

  const handleReset = () => {
    form.reset(DEFAULT_VALUES);
    runCalculation(toPayload(DEFAULT_VALUES), false);
  };

  const handlePresetClick = (years: number) => {
    form.setValue("durationYears", String(years), {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Input Form */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B1F3A] text-white dark:bg-[#2563EB]">
                  <Calculator className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle>Investment Parameters</CardTitle>
                  <CardDescription className="mt-0.5 text-xs">
                    Configure your monthly DCA strategy
                  </CardDescription>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={isLoading}
                title="Reset to default example"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>
          </CardHeader>

          <CardContent className="pt-5">
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-5"
              noValidate
            >
              {/* 1. Initial Investment */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="initialInvestment">
                    Initial Investment (THB)
                  </Label>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Optional
                  </span>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                    ฿
                  </span>
                  <Input
                    id="initialInvestment"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min={0}
                    placeholder="0"
                    className="pl-7 tabular-nums"
                    disabled={isLoading}
                    aria-invalid={!!form.formState.errors.initialInvestment}
                    {...form.register("initialInvestment")}
                  />
                </div>
                {form.formState.errors.initialInvestment ? (
                  <p className="text-xs text-[#DC2626]">
                    {form.formState.errors.initialInvestment.message}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Optional starting lump sum invested at Month 0 (defaults to
                    ฿0).
                  </p>
                )}
              </div>

              {/* 2. Monthly Investment */}
              <div className="space-y-1.5">
                <Label htmlFor="monthlyInvestment">
                  Monthly Investment (THB){" "}
                  <span className="text-[#DC2626]">*</span>
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                    ฿
                  </span>
                  <Input
                    id="monthlyInvestment"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min={1}
                    placeholder="5000"
                    className="pl-7 tabular-nums"
                    disabled={isLoading}
                    aria-invalid={!!form.formState.errors.monthlyInvestment}
                    {...form.register("monthlyInvestment")}
                  />
                </div>
                {form.formState.errors.monthlyInvestment ? (
                  <p className="text-xs text-[#DC2626]">
                    {form.formState.errors.monthlyInvestment.message}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Fixed recurring amount contributed at the end of every
                    month.
                  </p>
                )}
              </div>

              {/* 3. Investment Duration */}
              <div className="space-y-2">
                <Label htmlFor="durationYears">
                  Investment Duration (Years){" "}
                  <span className="text-[#DC2626]">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="durationYears"
                    type="number"
                    inputMode="numeric"
                    step={1}
                    min={1}
                    max={MAX_DURATION_YEARS}
                    placeholder="10"
                    className="pr-14 tabular-nums"
                    disabled={isLoading}
                    aria-invalid={!!form.formState.errors.durationYears}
                    {...form.register("durationYears")}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                    Years
                  </span>
                </div>

                {/* Preset Buttons */}
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Investment duration presets"
                >
                  {DURATION_PRESETS.map((years) => {
                    const active = Number(watchedDuration) === years;
                    return (
                      <Button
                        key={years}
                        type="button"
                        size="sm"
                        variant={active ? "secondary" : "outline"}
                        disabled={isLoading}
                        onClick={() => handlePresetClick(years)}
                        className="h-7 px-2.5 text-xs tabular-nums"
                      >
                        {years} Years
                      </Button>
                    );
                  })}
                </div>

                {form.formState.errors.durationYears ? (
                  <p className="text-xs text-[#DC2626]">
                    {form.formState.errors.durationYears.message}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Total investment horizon in whole years (1 to{" "}
                    {MAX_DURATION_YEARS} years).
                  </p>
                )}
              </div>

              {/* 4. Expected Annual Return */}
              <div className="space-y-1.5">
                <Label htmlFor="annualReturnRate">
                  Expected Annual Return (%){" "}
                  <span className="text-[#DC2626]">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="annualReturnRate"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min={MIN_ANNUAL_RETURN_RATE}
                    max={MAX_ANNUAL_RETURN_RATE}
                    placeholder="8"
                    className="pr-12 tabular-nums"
                    disabled={isLoading}
                    aria-invalid={!!form.formState.errors.annualReturnRate}
                    {...form.register("annualReturnRate")}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                    % / yr
                  </span>
                </div>
                {form.formState.errors.annualReturnRate ? (
                  <p className="text-xs text-[#DC2626]">
                    {form.formState.errors.annualReturnRate.message}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Assumed annual compound rate. Supports positive, zero, or
                    negative stress-test scenarios.
                  </p>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Calculating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Calculate My Investment
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right Column: Calculation Results */}
        <div className="lg:col-span-7">
          {errorMessage && !isLoading ? (
            <Card className="border-[#DC2626]/30">
              <CardContent className="flex flex-col items-center justify-center p-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#DC2626]/10 text-[#DC2626]">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">
                  Calculation Could Not Be Completed
                </h3>
                <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                  {errorMessage}
                </p>
                <Button
                  className="mt-5"
                  variant="outline"
                  onClick={() => form.handleSubmit(onSubmit)()}
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry Calculation
                </Button>
              </CardContent>
            </Card>
          ) : isLoading && !result ? (
            <div className="space-y-5">
              <div className="grid gap-4 md:grid-cols-3">
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-28 rounded-xl" />
              </div>
              <Skeleton className="h-[440px] rounded-xl" />
            </div>
          ) : result && lastInputs ? (
            <div
              className={
                isLoading
                  ? "pointer-events-none opacity-65 transition-opacity"
                  : "transition-opacity"
              }
            >
              <ResultsPanel
                result={result}
                initialInvestment={lastInputs.initialInvestment}
                compact
                headerAction={
                  <SavePlanDialog inputs={lastInputs} result={result} />
                }
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
