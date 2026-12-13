import { describe, it, expect } from 'vitest';
import { monthCommitment } from './allocationMath';
import { alloc } from '../test/fixtures';

const income = { base: 5000, total: 6000 };

describe('monthCommitment', () => {
  it('counts a monthly fixed payment every month', () => {
    const a = [alloc({ id: 'm', amount: 100 })];
    expect(monthCommitment(a, '2026-01', income, []).setAside).toBe(100);
    expect(monthCommitment(a, '2026-07', income, []).setAside).toBe(100);
  });
  it('counts a yearly payment only in its due month', () => {
    const a = [alloc({ id: 'y', amount: 1200, cycle: 'yearly', due_month: 3 })];
    expect(monthCommitment(a, '2026-03', income, []).yearlyDue).toBe(1200);
    expect(monthCommitment(a, '2026-04', income, []).setAside).toBe(0);
  });
  it('skips info-only payments', () => {
    const a = [alloc({ id: 'i', amount: 300, info_only: 1 })];
    expect(monthCommitment(a, '2026-03', income, []).setAside).toBe(0);
  });
  it('counts a one-off only in its tagged month', () => {
    const a = [alloc({ id: 'o', amount: 500, kind: 'oneoff', month: '2026-04', cycle: null })];
    expect(monthCommitment(a, '2026-04', income, []).oneoffs).toBe(500);
    expect(monthCommitment(a, '2026-05', income, []).setAside).toBe(0);
  });
  it('takes a percentage of salary, or of total income when bonuses are included', () => {
    expect(monthCommitment([alloc({ id: 'p', percent: 10 })], '2026-04', income, []).setAside).toBe(500);
    expect(monthCommitment([alloc({ id: 'p', percent: 10, percent_incl_bonus: 1 })], '2026-04', income, []).setAside).toBe(600);
  });
  it('applies an amount change only from its effective month', () => {
    const a = [alloc({ id: 'h', amount: 100 })];
    const history = [{ id: 'x', allocation_id: 'h', from_month: '2026-07', amount: 120, percent: null }];
    expect(monthCommitment(a, '2026-06', income, history).setAside).toBe(100);
    expect(monthCommitment(a, '2026-07', income, history).setAside).toBe(120);
  });
});
