import { describe, expect, it } from "vitest";
import { calculateDca, roundCurrency } from "@/lib/dca-calculator";
import { createPlanSchema, dcaCalculateSchema } from "@/lib/validations/dca";

describe("calculateDca", () => {
  it("matches the closed-form monthly compounding formula for positive return", () => {
    const P = 10_000;
    const C = 5_000;
    const years = 10;
    const r = 0.08;
    const n = years * 12;
    const i = Math.pow(1 + r, 1 / 12) - 1;
    const expectedFV =
      P * Math.pow(1 + i, n) + C * ((Math.pow(1 + i, n) - 1) / i);
    const expectedPrincipal = P + C * n;

    const result = calculateDca({
      initialInvestment: P,
      monthlyInvestment: C,
      durationYears: years,
      annualReturnRate: 8,
    });

    expect(result.totalPrincipal).toBe(610_000);
    expect(result.totalValue).toBeCloseTo(roundCurrency(expectedFV), 2);
    expect(result.compoundProfit).toBeCloseTo(
      roundCurrency(result.totalValue - expectedPrincipal),
      2
    );
    expect(result.yearlyBreakdown).toHaveLength(10);
    expect(result.yearlyBreakdown[9]).toEqual({
      year: 10,
      totalPrincipal: result.totalPrincipal,
      portfolioValue: result.totalValue,
      compoundProfit: result.compoundProfit,
    });
  });

  it("handles zero initial investment cleanly", () => {
    const result = calculateDca({
      initialInvestment: 0,
      monthlyInvestment: 3_000,
      durationYears: 5,
      annualReturnRate: 6,
    });

    expect(result.totalPrincipal).toBe(180_000);
    expect(result.totalValue).toBeGreaterThan(180_000);
    expect(result.compoundProfit).toBeGreaterThan(0);
    expect(result.yearlyBreakdown).toHaveLength(5);
  });

  it("handles zero expected annual return without division by zero", () => {
    const result = calculateDca({
      initialInvestment: 25_000,
      monthlyInvestment: 2_500,
      durationYears: 4,
      annualReturnRate: 0,
    });

    expect(result.totalPrincipal).toBe(145_000);
    expect(result.totalValue).toBe(145_000);
    expect(result.compoundProfit).toBe(0);
    expect(result.yearlyBreakdown[0]).toEqual({
      year: 1,
      totalPrincipal: 55_000,
      portfolioValue: 55_000,
      compoundProfit: 0,
    });
  });

  it("handles mathematically valid negative annual returns", () => {
    const P = 10_000;
    const C = 5_000;
    const years = 5;
    const r = -0.05;
    const n = years * 12;
    const i = Math.pow(1 + r, 1 / 12) - 1;
    const expectedFV =
      P * Math.pow(1 + i, n) + C * ((Math.pow(1 + i, n) - 1) / i);

    const result = calculateDca({
      initialInvestment: P,
      monthlyInvestment: C,
      durationYears: years,
      annualReturnRate: -5,
    });

    expect(result.totalPrincipal).toBe(310_000);
    expect(result.totalValue).toBeCloseTo(roundCurrency(expectedFV), 2);
    expect(result.compoundProfit).toBeLessThan(0);
  });

  it("throws RangeError for annual return <= -100%", () => {
    expect(() =>
      calculateDca({
        initialInvestment: 0,
        monthlyInvestment: 1_000,
        durationYears: 5,
        annualReturnRate: -100,
      })
    ).toThrow(RangeError);
  });

  it("throws RangeError when portfolio value overflows safe limits", () => {
    expect(() =>
      calculateDca({
        initialInvestment: 1_000_000_000,
        monthlyInvestment: 100_000_000,
        durationYears: 80,
        annualReturnRate: 100,
      })
    ).toThrow(RangeError);
  });
});

describe("Zod validation schemas", () => {
  it("defaults optional initialInvestment to 0", () => {
    const parsed = dcaCalculateSchema.parse({
      monthlyInvestment: 5000,
      durationYears: 10,
      annualReturnRate: 8,
    });
    expect(parsed.initialInvestment).toBe(0);
  });

  it("rejects negative initialInvestment, zero monthlyInvestment, and invalid duration", () => {
    expect(
      dcaCalculateSchema.safeParse({
        initialInvestment: -1,
        monthlyInvestment: 5000,
        durationYears: 10,
        annualReturnRate: 8,
      }).success
    ).toBe(false);

    expect(
      dcaCalculateSchema.safeParse({
        initialInvestment: 0,
        monthlyInvestment: 0,
        durationYears: 10,
        annualReturnRate: 8,
      }).success
    ).toBe(false);

    expect(
      dcaCalculateSchema.safeParse({
        initialInvestment: 0,
        monthlyInvestment: 5000,
        durationYears: 0,
        annualReturnRate: 8,
      }).success
    ).toBe(false);

    expect(
      dcaCalculateSchema.safeParse({
        initialInvestment: 0,
        monthlyInvestment: "5000",
        durationYears: 10,
        annualReturnRate: 8,
      }).success
    ).toBe(false);
  });

  it("validates createPlanSchema with trimmed name and optional description", () => {
    const parsed = createPlanSchema.parse({
      name: "  Retirement Fund  ",
      description: "   ",
      monthlyInvestment: 5000,
      durationYears: 20,
      annualReturnRate: 7.5,
    });
    expect(parsed.name).toBe("Retirement Fund");
    expect(parsed.description).toBeUndefined();
    expect(parsed.initialInvestment).toBe(0);
  });
});
