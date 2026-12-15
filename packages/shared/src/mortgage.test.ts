import { describe, expect, it } from "vitest";
import { calculateMortgage } from "./mortgage.ts";

describe("calculateMortgage", () => {
  it("computes a standard 30-year loan", () => {
    const result = calculateMortgage({
      price: 500_000,
      downPaymentPercent: 20,
      annualRatePercent: 6,
      years: 30,
    });
    expect(result.downPayment).toBe(100_000);
    expect(result.loanAmount).toBe(400_000);
    expect(result.monthlyPayment).toBeCloseTo(2398.2, 1);
  });

  it("handles a zero interest rate", () => {
    const result = calculateMortgage({
      price: 120_000,
      downPaymentPercent: 0,
      annualRatePercent: 0,
      years: 10,
    });
    expect(result.monthlyPayment).toBe(1000);
    expect(result.totalInterest).toBe(0);
  });
});
