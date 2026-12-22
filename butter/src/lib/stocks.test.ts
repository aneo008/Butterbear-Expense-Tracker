import { describe, it, expect } from 'vitest';
import { WATCHLIST } from '../constants/stocks';

describe('watchlist content', () => {
  it('lists the 14 tickers in order', () => {
    expect(WATCHLIST.map(s => s.ticker)).toEqual(
      ['VOO', 'EWJ', 'EWY', 'FXI', 'EWZ', 'AAPL', 'SPCX', 'GOOGL', 'META', 'ANT', 'TSM', 'NVDA', 'JNJ', 'PLTR']);
    expect(WATCHLIST.map(s => s.group)).toEqual(
      ['ETFs', 'ETFs', 'ETFs', 'ETFs', 'ETFs', 'Tech', 'Tech', 'Tech', 'Tech', 'Tech', 'Chips', 'Chips', 'Healthcare', 'Defence']);
  });
  it('every entry has a short plain description and a source', () => {
    for (const s of WATCHLIST) {
      expect(s.about.length, s.ticker).toBeGreaterThan(20);
      expect(s.about.length, s.ticker).toBeLessThanOrEqual(200);
      expect(s.sources.some(u => u.startsWith('https://')), s.ticker).toBe(true);
    }
  });
  it('exactly the five ETFs carry fund facts', () => {
    const withEtf = WATCHLIST.filter(s => s.etf).map(s => s.ticker);
    expect(withEtf).toEqual(['VOO', 'EWJ', 'EWY', 'FXI', 'EWZ']);
    for (const s of WATCHLIST.filter(x => x.etf)) {
      if (s.etf!.expenseRatio !== undefined) expect(s.etf!.expenseRatio, s.ticker).toMatch(/^\d+\.\d{2}%$/);
      expect(s.etf!.tracks.length).toBeGreaterThan(5);
    }
  });
  it('never reads as advice', () => {
    for (const s of WATCHLIST) expect(/you should buy|guaranteed|recommend/i.test(s.about), s.ticker).toBe(false);
  });
});

it('records the Vanguard fee and distinguishes regular payouts from price returns', () => {
  expect(WATCHLIST.find(s => s.ticker === 'VOO')?.etf).toMatchObject({
    tracks: 'S&P 500 Index', expenseRatio: '0.03%',
  });
  expect(WATCHLIST.filter(s => s.regularPayout === false).map(s => s.ticker)).toEqual(['SPCX', 'ANT', 'PLTR']);
  expect(WATCHLIST.filter(s => s.regularPayout)).toHaveLength(11);
});
