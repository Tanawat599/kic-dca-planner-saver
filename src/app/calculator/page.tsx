import type { Metadata } from "next";
import { calculateDca } from "@/lib/dca-calculator";
import { CalculatorWorkspace } from "@/components/dca/calculator-workspace";
import type { DcaCalculationInput } from "@/types/dca";

export const metadata: Metadata = {
  title: "DCA Calculator",
  description:
    "Calculate Dollar-Cost Averaging projections with monthly compounding and visualize your portfolio growth.",
};

const INITIAL_INPUTS: DcaCalculationInput = {
  initialInvestment: 0,
  monthlyInvestment: 5000,
  durationYears: 10,
  annualReturnRate: 8,
};

export default function CalculatorPage() {
  const initialResult = calculateDca(INITIAL_INPUTS);

  return (
    <CalculatorWorkspace
      initialInputs={INITIAL_INPUTS}
      initialResult={initialResult}
    />
  );
}
