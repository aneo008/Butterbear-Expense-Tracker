import { describe, it, expect } from 'vitest';
import { effectiveStreak, streakMultiplier, dailyCap, coinsForLog, chestFor, backfilledClaims } from './streak';

describe('streak economy', () => {
  it('keeps the streak when the last log was yesterday', () => {
    expect(effectiveStreak(5, '2026-12-12', '2026-12-13')).toBe(5);
  });
  it('shows 0 once a day has been missed', () => {
    expect(effectiveStreak(5, '2026-12-10', '2026-12-13')).toBe(0);
  });
  it('steps the multiplier at the tier thresholds', () => {
    expect(streakMultiplier(2)).toBe(1.0);
    expect(streakMultiplier(7)).toBe(1.5);
    expect(streakMultiplier(100)).toBe(3.0);
  });
  it('scales the daily cap with the multiplier', () => {
    expect(dailyCap(7)).toBe(90);
  });
  it('pays base plus first-log bonus', () => {
    expect(coinsForLog(0, true)).toBe(15);
  });
  it('pays chests only on milestone days', () => {
    expect(chestFor(7)).toBe(50);
    expect(chestFor(8)).toBe(0);
  });
  it('backfills every milestone at or below the longest streak', () => {
    expect(backfilledClaims(30, [100])).toEqual([3, 7, 14, 30, 100]);
  });
});
