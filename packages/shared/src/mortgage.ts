import { z } from "zod";

export const mortgageInputSchema = z.object({
  price: z.number().min(1).describe("Purchase price in USD"),
  downPaymentPercent: z.number().min(0).max(100).default(20),
  annualRatePercent: z.number().min(0).max(25).default(6.5),
  years: z.number().int().min(5).max(40).default(30),
});
export type MortgageInput = z.infer<typeof mortgageInputSchema>;

export type MortgageBreakdown = MortgageInput & {
  downPayment: number;
  loanAmount: number;
  monthlyPayment: number;
  totalInterest: number;
};

/**
 * Standard fixed-rate amortization formula.
 * Shared by the agent tool (server) and the interactive widget (browser).
 */
export function calculateMortgage(input: MortgageInput): MortgageBreakdown {
  const downPayment = input.price * (input.downPaymentPercent / 100);
  const loanAmount = input.price - downPayment;
  const months = input.years * 12;
  const monthlyRate = input.annualRatePercent / 100 / 12;

  const monthlyPayment =
    monthlyRate === 0
      ? loanAmount / months
      : (loanAmount * monthlyRate) / (1 - (1 + monthlyRate) ** -months);

  return {
    ...input,
    downPayment: round(downPayment),
    loanAmount: round(loanAmount),
    monthlyPayment: round(monthlyPayment),
    totalInterest: round(monthlyPayment * months - loanAmount),
  };
}

const round = (value: number) => Math.round(value * 100) / 100;
