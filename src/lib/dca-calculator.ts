import type {
  DcaCalculationInput,
  DcaCalculationResult,
  YearlyBreakdownItem,
} from "@/types/dca";

/**
 * Maximum safe monetary threshold (1 quadrillion THB) to guard against
 * floating-point overflow or unrealistic exponential blow-up.
 */
const MAX_SAFE_PORTFOLIO_VALUE = 1e15;

/**
 * Rounds a number to 2 decimal places using half-away-from-zero semantics
 * while avoiding negative zero (-0).
 */
export function roundCurrency(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Calculates Dollar-Cost Averaging (DCA) investment projections using
 * monthly compounding with contributions made at the end of each month.
 *
 * Formulas:
 *   r = annualReturnRate / 100
 *   i = (1 + r)^(1/12) - 1              (effective monthly return rate)
 *   n = durationYears * 12              (total number of months)
 *
 *   If i !== 0:
 *     FV = P * (1 + i)^n + C * [((1 + i)^n - 1) / i]
 *   If i === 0:
 *     FV = P + (C * n)
 *
 *   Total Principal = P + (C * n)
 *   Compound Profit = FV - Total Principal
 *
 * Assumptions:
 *   - Initial investment (P) is invested at Month 0 and compounds from Month 1.
 *   - Monthly contributions (C) are added at the end of each month.
 *   - No premature rounding is performed during monthly iterations; figures are
 *     rounded to 2 decimal places only when constructing output snapshots.
 */
export function calculateDca(input: DcaCalculationInput): DcaCalculationResult {
  const P = input.initialInvestment;
  const C = input.monthlyInvestment;
  const years = input.durationYears;
  const r = input.annualReturnRate / 100;

  if (1 + r <= 0) {
    throw new RangeError(
      "Expected annual return rate must be greater than -100% for monthly compounding."
    );
  }

  const totalMonths = years * 12;
  const monthlyRate = r === 0 ? 0 : Math.pow(1 + r, 1 / 12) - 1;

  let currentValue = P;
  let currentPrincipal = P;
  const yearlyBreakdown: YearlyBreakdownItem[] = [];

  for (let month = 1; month <= totalMonths; month++) {
    if (monthlyRate !== 0) {
      currentValue = currentValue * (1 + monthlyRate);
    }
    currentValue += C;
    currentPrincipal += C;

    if (
      !Number.isFinite(currentValue) ||
      Math.abs(currentValue) > MAX_SAFE_PORTFOLIO_VALUE
    ) {
      throw new RangeError(
        "Projected portfolio value exceeds safe calculation limits. Please reduce the return rate, duration, or contribution amounts."
      );
    }

    if (month % 12 === 0) {
      const year = month / 12;
      const roundedPrincipal = roundCurrency(currentPrincipal);
      const roundedPortfolio = roundCurrency(currentValue);
      const roundedProfit = roundCurrency(roundedPortfolio - roundedPrincipal);

      yearlyBreakdown.push({
        year,
        totalPrincipal: roundedPrincipal,
        portfolioValue: roundedPortfolio,
        compoundProfit: roundedProfit,
      });
    }
  }

  const totalPrincipal = roundCurrency(currentPrincipal);
  const totalValue = roundCurrency(currentValue);
  const compoundProfit = roundCurrency(totalValue - totalPrincipal);

  return {
    totalPrincipal,
    compoundProfit,
    totalValue,
    yearlyBreakdown,
  };
}
