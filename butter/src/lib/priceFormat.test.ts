import { describe, it, expect } from 'vitest';
import { pricesAsOf, formatChange } from './priceFormat';
import { Quote } from './priceData';

const q = (f: Partial<Quote>): Quote => ({ ticker: 'X', name: '', open: null, price: null, prevClose: null, dayHigh: null,
  dayLow: null, high52: null, low52: null, tradeDate: null, tradeTime: null, ...f });

describe('pricesAsOf', () => {
  it('uses the newest quote time', () => {
    const data = { history: {}, fetchedAt: 'x', quotes: {
      A: q({ tradeDate: '2026-12-21', tradeTime: '12:14' }),
      B: q({ tradeDate: '2026-12-21', tradeTime: '15:59' }),
      C: q({ tradeDate: '2026-12-18', tradeTime: '16:00' }),
    } };
    expect(pricesAsOf(data)).toBe('Prices as of 21 Dec 2026, 15:59 New York');
  });
  it('is null without data or trade times', () => {
    expect(pricesAsOf(null)).toBeNull();
    expect(pricesAsOf({ history: {}, quotes: { A: q({}) }, fetchedAt: 'x' })).toBeNull();
  });
});

describe('formatChange', () => {
  it('signs up and down moves', () => {
    expect(formatChange(q({ price: 110, prevClose: 100 }))).toEqual({ text: '+10.00 (+10.0%)', up: true });
    expect(formatChange(q({ price: 99.5, prevClose: 100 }))).toEqual({ text: '−0.50 (−0.5%)', up: false });
    expect(formatChange(undefined)).toBeNull();
  });
});

it('uses only the selected stock time even when an ETF has a later timestamp', () => {
  const data = { history: {}, fetchedAt: 'x', quotes: {
    VOO: q({ tradeDate: '2026-12-21', tradeTime: '20:00' }),
    TSM: q({ tradeDate: '2026-12-21', tradeTime: '16:00' }),
  } };
  expect(pricesAsOf(data, 'TSM')).toBe('Prices as of 21 Dec 2026, 16:00 New York');
  expect(pricesAsOf(data, 'ANT')).toBeNull();
});
