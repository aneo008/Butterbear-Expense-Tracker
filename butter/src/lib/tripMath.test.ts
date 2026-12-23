import { describe, it, expect } from 'vitest';
import { Expense, Trip } from '../db/types';
import {
  toSgd, parseRate, tripOf, ordinaryExpenses, yearExpenses, tripSpentForYear, tripsInMonth, tripsInYear,
  breakdown, monthSections, tripStats, startingCurrency, resolveEntry, finishedEndDate, tripPrompt, moveEntry, rateAsText,
} from './tripMath';

const japan: Trip = {
  id: 'japan', name: 'Japan', start_date: '2026-12-28', end_date: '2027-01-05',
  currency: 'JPY', rate: 115, status: 'on', created_at: '2026-03-01T00:00:00.000Z',
};
const exp = (id: string, amount: number, spent_at: string, more: Partial<Expense> = {}): Expense => ({
  id, amount, category_id: 'food', note: null, spent_at, created_at: `${spent_at}T00:00:00.000Z`, ...more,
});
const trip = { trip_id: 'japan' };
const all: Expense[] = [
  exp('t1', 100, '2026-12-20', trip),
  exp('t2', 200, '2026-12-30', trip),
  exp('t3', 300, '2027-01-03', trip),
  exp('o1', 10, '2026-12-31'),
  exp('o2', 20, '2027-01-02'),
];
const sum = (es: Expense[]) => es.reduce((s, e) => s + e.amount, 0);

describe('conversion', () => {
  it('converts and rounds to cents', () => {
    expect(toSgd(1200, 115)).toBe(10.43);
  });
  it('rejects unusable rates', () => {
    for (const dir of ['perSgd', 'perForeign'] as const) {
      for (const text of ['', '0', '-1', 'abc']) expect(parseRate(text, dir)).toBeNull();
    }
    expect(parseRate('115', 'perSgd')).toBe(115);
    expect(parseRate('1.72', 'perForeign')).toBeCloseTo(0.5814, 4);
  });
  it('reads a decimal comma as a decimal, not a thousands mark', () => {
    expect(parseRate('115,5', 'perSgd')).toBe(115.5);
    expect(parseRate('0,0087', 'perSgd')).toBe(0.0087);
    expect(parseRate('1,150', 'perSgd')).toBe(1150);
    expect(parseRate('16,500.5', 'perSgd')).toBe(16500.5);
    expect(parseRate('1,2,3', 'perSgd')).toBeNull();
  });
  it('shows a saved rate either way round', () => {
    expect(rateAsText(115, 'perSgd')).toBe('115');
    expect(rateAsText(115, 'perForeign')).toBe('0.00869565');
    expect(rateAsText(0.0000001, 'perSgd')).toBe('0.0000001');
  });
  it('starts in SGD until a rate and the start date', () => {
    expect(startingCurrency(japan, '2026-12-27')).toBe('SGD');
    expect(startingCurrency(japan, '2026-12-28')).toBe('JPY');
    expect(startingCurrency({ ...japan, rate: null }, '2026-12-28')).toBe('SGD');
  });
});

describe('resolveEntry', () => {
  const saved = exp('j', 10.91, '2026-12-30', { ...trip, original_amount: 1200, original_currency: 'JPY' });
  it('converts a new foreign entry', () => {
    expect(resolveEntry(1200, 'JPY', japan, null)).toEqual({ amount: 10.43, original_amount: 1200, original_currency: 'JPY' });
  });
  it('keeps an SGD entry in SGD when moved into a trip', () => {
    expect(resolveEntry(50, 'SGD', japan, exp('old', 50, '2026-05-01')))
      .toEqual({ amount: 50, original_amount: null, original_currency: null });
  });
  it('does not re-convert an untouched amount', () => {
    expect(resolveEntry(1200, 'JPY', japan, saved).amount).toBe(10.91);
    expect(resolveEntry(1300, 'JPY', japan, saved).amount).toBe(11.3);
  });
  it('keeps its saved SGD when moved to another trip in the same currency', () => {
    const osaka = { ...japan, id: 'osaka', rate: 100 };
    expect(resolveEntry(1200, 'JPY', osaka, saved).amount).toBe(saved.amount);
    expect(resolveEntry(1300, 'JPY', osaka, saved).amount).toBe(13);
  });
});

describe('changing the trip on a saved entry', () => {
  const ramen = exp('r', 10.43, '2026-12-29', { trip_id: 'japan', original_amount: 1200, original_currency: 'JPY' });
  const usa: Trip = { ...japan, id: 'usa', currency: 'USD', rate: 0.74 };
  it('shows the saved SGD when an untouched foreign entry leaves its trip', () => {
    expect(moveEntry(ramen, null, 'JPY', 1200)).toEqual({ currency: 'SGD', value: 10.43 });
    expect(moveEntry(ramen, usa, 'JPY', 1200)).toEqual({ currency: 'SGD', value: 10.43 });
  });
  it('gives the foreign amount back when its trip is picked again', () => {
    expect(moveEntry(ramen, japan, 'SGD', 10.43)).toEqual({ currency: 'JPY', value: 1200 });
  });
  it('keeps digits that were changed', () => {
    expect(moveEntry(ramen, null, 'JPY', 1500)).toEqual({ currency: 'SGD', value: 1500 });
    expect(moveEntry(ramen, japan, 'SGD', 12)).toEqual({ currency: 'SGD', value: 12 });
  });
  it('leaves an SGD entry in SGD', () => {
    expect(moveEntry(exp('o', 50, '2026-05-01'), japan, 'SGD', 50)).toEqual({ currency: 'SGD', value: 50 });
  });
});

describe('where an expense counts', () => {
  it('counts a trip wholly in the year it started', () => {
    expect(sum(yearExpenses(all, [japan], 2026))).toBe(610);
    expect(sum(yearExpenses(all, [japan], 2027))).toBe(20);
    expect(tripSpentForYear(all, [japan], 2026)).toBe(600);
    expect(tripSpentForYear(all, [japan], 2027)).toBe(0);
  });
  it('every expense lands in exactly one year', () => {
    expect(sum(yearExpenses(all, [japan], 2026)) + sum(yearExpenses(all, [japan], 2027))).toBe(sum(all));
  });
  it("splits a trip's line across its months", () => {
    expect(tripsInMonth(all, [japan], '2026-12')).toEqual([{ trip: japan, total: 300 }]);
    expect(tripsInMonth(all, [japan], '2027-01')).toEqual([{ trip: japan, total: 300 }]);
    expect(tripsInMonth(all, [japan], '2026-11')).toEqual([]);
  });
  it('treats an orphan link as ordinary', () => {
    const orphan = exp('x', 7, '2027-02-01', { trip_id: 'gone' });
    expect(tripOf(orphan, [japan])).toBeNull();
    expect(ordinaryExpenses([orphan, all[0]], [japan])).toEqual([orphan]);
    expect(yearExpenses([orphan], [japan], 2027)).toEqual([orphan]);
  });
  it('lists trips by the year they started, newest first', () => {
    const korea: Trip = { ...japan, id: 'korea', name: 'Korea', start_date: '2026-06-03', end_date: '2026-06-10' };
    expect(tripsInYear(all, [korea, japan], 2026)).toEqual([{ trip: japan, total: 600 }, { trip: korea, total: 0 }]);
    expect(tripsInYear(all, [korea, japan], 2027)).toEqual([]);
  });
  it('month sections separate trip money', () => {
    const newestFirst = [all[2], all[4], all[3], all[1], all[0]];
    const [jan, dec] = monthSections(newestFirst, [japan]);
    expect(jan).toMatchObject({ month: '2027-01', total: 20, tripTotal: 300 });
    expect(dec).toMatchObject({ month: '2026-12', total: 10, tripTotal: 300 });
    expect(dec.data.map(e => e.id)).toEqual(['o1', 't2', 't1']);
  });
  it('groups by category, biggest first', () => {
    expect(breakdown([exp('a', 5, '2026-01-01'), exp('b', 9, '2026-01-01', { category_id: 'fun' }), exp('c', 1, '2026-01-01')]))
      .toEqual([{ category_id: 'fun', total: 9, count: 1 }, { category_id: 'food', total: 6, count: 2 }]);
  });
});

describe('tripStats', () => {
  it('averages the whole trip over its full length', () => {
    for (const today of ['2026-12-01', '2026-12-28', '2027-01-10']) {
      const s = tripStats(japan, all, today);
      expect(s.total).toBe(600);
      expect(s.days).toBe(9);
      expect(s.avgPerDay).toBeCloseTo(600 / 9);
    }
  });
  it('a late charge raises the average', () => {
    const s = tripStats(japan, [...all, exp('late', 90, '2027-01-07', trip)], '2027-01-10');
    expect(s.avgPerDay).toBeCloseTo(690 / 9);
  });
  it('has no average without a length', () => {
    const open = { ...japan, end_date: null };
    expect(tripStats(open, all, '2026-12-20')).toMatchObject({ days: 0, avgPerDay: null });
    expect(tripStats(open, all, '2026-12-28')).toMatchObject({ days: 1, avgPerDay: 600 });
  });
  it('adds up only what was typed in the trip currency', () => {
    const s = tripStats(japan, [
      exp('a', 10.43, '2026-12-30', { ...trip, original_amount: 1200, original_currency: 'JPY' }),
      exp('b', 50, '2026-12-30', trip),
    ], '2026-12-30');
    expect(s).toMatchObject({ total: 60.43, foreignTotal: 1200 });
  });
});

describe('finish date', () => {
  it('ends today unless the trip already ended', () => {
    expect(finishedEndDate({ ...japan, end_date: null }, '2027-01-02')).toBe('2027-01-02');
    expect(finishedEndDate(japan, '2027-01-02')).toBe('2027-01-02');
    expect(finishedEndDate(japan, '2027-01-09')).toBe('2027-01-05');
    expect(finishedEndDate(japan, '2026-12-01')).toBe('2026-12-28');
  });
});

describe('tripPrompt', () => {
  const korea: Trip = { ...japan, id: 'korea', name: 'Korea', status: 'planned', start_date: '2027-01-06', end_date: '2027-01-12' };
  const planned: Trip = { ...japan, status: 'planned' };
  it('asks once to start a planned trip that has begun', () => {
    expect(tripPrompt([planned], '2026-12-27', [], null)).toBeNull();
    expect(tripPrompt([planned], '2026-12-28', [], null)).toEqual({ kind: 'start', trip: planned, switchFrom: null });
    expect(tripPrompt([planned], '2026-12-28', ['japan'], null)).toBeNull();
    expect(tripPrompt([planned], '2027-01-06', [], null)).toBeNull();
  });
  it('offers to switch when another trip is on', () => {
    const longJapan = { ...japan, end_date: null };
    expect(tripPrompt([longJapan, korea], '2027-01-06', [], null)).toEqual({ kind: 'start', trip: korea, switchFrom: longJapan });
  });
  it('asks to finish first, once a day', () => {
    expect(tripPrompt([japan], '2027-01-05', [], null)).toBeNull();
    expect(tripPrompt([korea, japan], '2027-01-06', [], null)).toEqual({ kind: 'finish', trip: japan, switchFrom: null });
    expect(tripPrompt([japan], '2027-01-06', [], '2027-01-06')).toBeNull();
    expect(tripPrompt([japan], '2027-01-07', [], '2027-01-06')?.kind).toBe('finish');
  });
  it('leaves finished trips alone', () => {
    expect(tripPrompt([{ ...japan, status: 'finished' }], '2027-01-06', [], null)).toBeNull();
  });
});
