import { describe, it, expect } from 'vitest';
import { addDaysISO, addMonths, monthRange } from './date';

describe('date helpers', () => {
  it('steps back across a month end', () => {
    expect(addDaysISO('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('adds months across year boundaries', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-11', 14)).toBe('2028-01');
  });
  it('builds an inclusive month range', () => {
    expect(monthRange('2026-11', '2027-02')).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
  });
  it('falls back to just the end month without a start', () => {
    expect(monthRange(null, '2026-12')).toEqual(['2026-12']);
  });
});
