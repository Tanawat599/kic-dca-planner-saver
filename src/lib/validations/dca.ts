import { z } from "zod";

export const MAX_INITIAL_INVESTMENT = 1_000_000_000; // 1B THB
export const MAX_MONTHLY_INVESTMENT = 100_000_000; // 100M THB
export const MAX_DURATION_YEARS = 80;
export const MIN_ANNUAL_RETURN_RATE = -95;
export const MAX_ANNUAL_RETURN_RATE = 100;

const finiteNumber = (label: string) =>
  z
    .number({
      error: `${label} must be a valid number`,
    })
    .finite(`${label} must be a finite number`);

export const dcaCalculateSchema = z.object({
  initialInvestment: finiteNumber("Initial investment")
    .min(0, "Initial investment cannot be negative")
    .max(
      MAX_INITIAL_INVESTMENT,
      `Initial investment cannot exceed ${MAX_INITIAL_INVESTMENT.toLocaleString()} THB`
    )
    .default(0),
  monthlyInvestment: finiteNumber("Monthly investment")
    .gt(0, "Monthly investment must be greater than 0")
    .max(
      MAX_MONTHLY_INVESTMENT,
      `Monthly investment cannot exceed ${MAX_MONTHLY_INVESTMENT.toLocaleString()} THB`
    ),
  durationYears: finiteNumber("Investment duration")
    .int("Investment duration must be a whole number of years")
    .min(1, "Investment duration must be at least 1 year")
    .max(
      MAX_DURATION_YEARS,
      `Investment duration cannot exceed ${MAX_DURATION_YEARS} years`
    ),
  annualReturnRate: finiteNumber("Expected annual return")
    .min(
      MIN_ANNUAL_RETURN_RATE,
      `Expected annual return must be at least ${MIN_ANNUAL_RETURN_RATE}%`
    )
    .max(
      MAX_ANNUAL_RETURN_RATE,
      `Expected annual return cannot exceed ${MAX_ANNUAL_RETURN_RATE}%`
    ),
});

export const createPlanSchema = dcaCalculateSchema.extend({
  name: z
    .string({ error: "Plan name is required" })
    .trim()
    .min(1, "Plan name is required")
    .max(100, "Plan name must be 100 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export const planIdSchema = z
  .string()
  .trim()
  .min(1, "Plan ID is required")
  .max(64, "Invalid plan ID");

export type DcaCalculateSchemaInput = z.input<typeof dcaCalculateSchema>;
export type DcaCalculateSchemaOutput = z.output<typeof dcaCalculateSchema>;
export type CreatePlanSchemaInput = z.input<typeof createPlanSchema>;
export type CreatePlanSchemaOutput = z.output<typeof createPlanSchema>;
