export interface YearlyBreakdownItem {
  year: number;
  totalPrincipal: number;
  portfolioValue: number;
  compoundProfit: number;
}

export interface DcaCalculationInput {
  initialInvestment: number;
  monthlyInvestment: number;
  durationYears: number;
  annualReturnRate: number;
}

export interface DcaCalculationResult {
  totalPrincipal: number;
  compoundProfit: number;
  totalValue: number;
  yearlyBreakdown: YearlyBreakdownItem[];
}

export interface InvestmentPlanDTO {
  id: string;
  name: string;
  description: string | null;
  initialInvestment: number;
  monthlyInvestment: number;
  durationYears: number;
  annualReturnRate: number;
  totalPrincipal: number;
  compoundProfit: number;
  totalValue: number;
  yearlyBreakdown: YearlyBreakdownItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    message: string;
    code?: string;
    details?: Record<string, string[]>;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
