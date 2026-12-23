import { describe, it, expect } from 'vitest';
import { yearSummary, YearSummaryInput } from './yearMath';

const empty: YearSummaryInput = {
  base: null, salaryHistory: [], overrides: [], events: [], allocations: [],
  allocationAmountHistory: [], monthlyTotals: [],
};

describe('yearSummary', () => {
  it('only aggregates January through the current month this year', () => {
    const s = yearSummary(2026, '2026-03', {
      ...empty,
      base: 1000,
      monthlyTotals: [{ month: '2026-02', total: 50 }, { month: '2026-06', total: 999 }],
    });
    expect(s.elapsedMonths).toBe(3);
    expect(s.months).toHaveLength(3);
    expect(s.income).toBe(3000);
    expect(s.spent).toBe(50);
  });
  it('returns zeros for an empty year without NaN', () => {
    const s = yearSummary(2025, '2026-03', empty);
    expect(s.elapsedMonths).toBe(12);
    expect(s.income).toBe(0);
    expect(s.spent).toBe(0);
    expect(s.savingsRate).toBe(0);
  });
  it('adds trip spending to the year but not its months', () => {
    const s = yearSummary(2026, '2026-03', {
      ...empty, base: 1000, monthlyTotals: [{ month: '2026-02', total: 50 }], tripSpent: 600,
    });
    expect(s).toMatchObject({ spent: 650, remaining: 2350, tripSpent: 600 });
    expect(s.savingsRate).toBeCloseTo(2350 / 3000);
    expect(s.months[1].spent).toBe(50);
  });
});
