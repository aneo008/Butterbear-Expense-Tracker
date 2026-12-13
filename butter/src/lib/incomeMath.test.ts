import { describe, it, expect } from 'vitest';
import { incomeForMonth } from './incomeMath';

describe('incomeForMonth precedence', () => {
  const base = 5000;
  const salary = [{ id: 's', from_month: '2026-06', amount: 6000 }];
  const overrides = [{ id: 'o', month: '2026-08', amount: 7000 }];
  const events = [{ id: 'e', label: 'Bonus', month: '2026-08', amount: 1000 }];

  it('uses the base before any salary change', () => {
    expect(incomeForMonth(base, salary, overrides, events, '2026-05')).toBe(5000);
  });
  it('uses the effective salary from its month on', () => {
    expect(incomeForMonth(base, salary, overrides, events, '2026-07')).toBe(6000);
  });
  it('lets an override win and adds bonuses on top', () => {
    expect(incomeForMonth(base, salary, overrides, events, '2026-08')).toBe(8000);
  });
  it('returns null when nothing is set', () => {
    expect(incomeForMonth(null, [], [], [], '2026-08')).toBeNull();
  });
});
