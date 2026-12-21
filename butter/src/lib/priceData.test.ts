import { describe, it, expect } from 'vitest';
import { parseCsv, looksLikeCsv, parseHistory, parseToday, seriesFor, dayChange, PriceSnapshot, Quote } from './priceData';

const HIST_HEADER = 'Date,Ticker,Open,Close';
const TODAY_HEADER = 'Ticker,Name,Open,Price,Prev close,Day high,Day low,52-week high,52-week low,Trade time';

const quote = (fields: Partial<Quote>): Quote => ({
  ticker: 'AAPL', name: 'Apple Inc', open: null, price: null, prevClose: null, dayHigh: null,
  dayLow: null, high52: null, low52: null, tradeDate: null, tradeTime: null, ...fields,
});

describe('parseCsv', () => {
  it('parses quoted fields', () => {
    expect(parseCsv('a,"b,c"\r\n1,2')).toEqual([['a', 'b,c'], ['1', '2']]);
  });
  it('handles escaped quotes and a trailing newline', () => {
    expect(parseCsv('"say ""hi""",x\n')).toEqual([['say "hi"', 'x']]);
  });
});

describe('looksLikeCsv', () => {
  it('rejects an HTML body', () => {
    expect(looksLikeCsv('<!DOCTYPE html><html>…', HIST_HEADER)).toBe(false);
    expect(looksLikeCsv(`${HIST_HEADER}\n2026-12-18,AAPL,1,2`, HIST_HEADER)).toBe(true);
    expect(looksLikeCsv(`\uFEFF${HIST_HEADER}\r\n`, HIST_HEADER)).toBe(true);
  });
});

describe('parseHistory', () => {
  it('groups history by ticker in date order', () => {
    const h = parseHistory(`${HIST_HEADER}\n2026-12-18,AAPL,10,11\n2026-12-17,AAPL,9,10\n2026-12-18,VOO,600,601`);
    expect(h.AAPL).toEqual([{ date: '2026-12-17', open: 9, close: 10 }, { date: '2026-12-18', open: 10, close: 11 }]);
    expect(h.VOO).toHaveLength(1);
  });
  it('keeps one bar per date, the last one written', () => {
    const h = parseHistory(`${HIST_HEADER}\n2026-12-18,AAPL,10,11\n2026-12-18,AAPL,10,12\n2026-12-19,AAPL,1,2`);
    expect(h.AAPL).toEqual([{ date: '2026-12-18', open: 10, close: 12 }, { date: '2026-12-19', open: 1, close: 2 }]);
  });
  it('skips #N/A and blank cells', () => {
    const h = parseHistory(`${HIST_HEADER}\n2026-12-17,AAPL,9,#N/A\n2026-12-18,AAPL,,11\n,AAPL,1,2\n2026-12-19,AAPL,3,4`);
    expect(h.AAPL).toEqual([{ date: '2026-12-19', open: 3, close: 4 }]);
  });
});

describe('parseToday', () => {
  it('reads every field and the trade time', () => {
    const t = parseToday(`${TODAY_HEADER}\nVOO,Vanguard S&P 500 ETF,672.34,669.75,668.66,674.31,669.75,718.47,578.46,12/21/2026 12:14:08`);
    expect(t.VOO).toEqual({
      ticker: 'VOO', name: 'Vanguard S&P 500 ETF', open: 672.34, price: 669.75, prevClose: 668.66,
      dayHigh: 674.31, dayLow: 669.75, high52: 718.47, low52: 578.46, tradeDate: '2026-12-21', tradeTime: '12:14',
    });
  });
  it('skips #N/A and blank cells, keeping the rest', () => {
    const t = parseToday(`${TODAY_HEADER}\nANT,"Anthropic, PBC",#N/A,#N/A,155.07,,,,,#N/A`);
    expect(t.ANT.name).toBe('Anthropic, PBC');
    expect(t.ANT.price).toBeNull();
    expect(t.ANT.prevClose).toBe(155.07);
    expect(t.ANT.tradeDate).toBeNull();
  });
});

describe('seriesFor', () => {
  const snap = (history: PriceSnapshot['history'], q: Quote): PriceSnapshot => ({ history, quotes: { AAPL: q }, fetchedAt: 'x' });
  it("adds today's bar when newer", () => {
    const s = seriesFor('AAPL', snap({ AAPL: [{ date: '2026-12-18', open: 5, close: 6 }] }, quote({ open: 1, price: 2, tradeDate: '2026-12-21' })));
    expect(s.at(-1)).toEqual({ date: '2026-12-21', open: 1, close: 2 });
    expect(s).toHaveLength(2);
  });
  it("does not duplicate today's bar", () => {
    const s = seriesFor('AAPL', snap({ AAPL: [{ date: '2026-12-21', open: 1, close: 2 }] }, quote({ open: 1, price: 2.5, tradeDate: '2026-12-21' })));
    expect(s).toHaveLength(1);
  });
  it('works with no history or no quote', () => {
    expect(seriesFor('AAPL', { history: {}, quotes: {}, fetchedAt: 'x' })).toEqual([]);
    expect(seriesFor('AAPL', snap({}, quote({ open: 1, price: 2, tradeDate: '2026-12-21' })))).toHaveLength(1);
  });
});

describe('dayChange', () => {
  it('day change', () => {
    expect(dayChange(quote({ price: 110, prevClose: 100 }))).toEqual({ abs: 10, pct: 0.1 });
    expect(dayChange(quote({ price: null, prevClose: 100 }))).toBeNull();
    expect(dayChange(quote({ price: 5, prevClose: 0 }))).toBeNull();
  });
});
