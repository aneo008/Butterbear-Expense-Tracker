import { describe, it, expect, beforeEach, vi } from 'vitest';
import { installMemoryStorage, MemoryStorage } from '../test/memoryStorage';
import { PRICE_CACHE_KEY, HISTORY_CSV_URL, TODAY_CSV_URL } from './priceLoader';

vi.mock('../constants/stocks', () => ({ WATCHLIST: [{ ticker: 'AAPL' }] }));

// The loader keeps the newest snapshot in module state (also its in-session fallback
// when storage can't be written), so each test gets a fresh copy of the module.
let loadPrices: typeof import('./priceLoader').loadPrices;
let readCachedPrices: typeof import('./priceLoader').readCachedPrices;

const HIST = 'Date,Ticker,Open,Close\n2026-12-18,AAPL,10,11';
const TODAY = 'Ticker,Name,Open,Price,Prev close,Day high,Day low,52-week high,52-week low,Trade time\nAAPL,Apple Inc,12,13,11,14,11.5,20,5,12/21/2026 12:00:00';
const TODAY2 = TODAY.replace('Apple Inc,12,13', 'Apple Inc,12,99');

let store: MemoryStorage;
const okFetch = (today = TODAY) => async (url: string) => (url === HISTORY_CSV_URL ? HIST : url === TODAY_CSV_URL ? today : 'nope');

beforeEach(async () => {
  store = installMemoryStorage();
  vi.resetModules();
  ({ loadPrices, readCachedPrices } = await import('./priceLoader'));
});

describe('loadPrices', () => {
  it('fetches and caches', async () => {
    const r = await loadPrices(okFetch());
    expect(r.error).toBeNull();
    expect(r.fromCache).toBe(false);
    expect(r.data!.quotes.AAPL.price).toBe(13);
    expect(store.map.has(PRICE_CACHE_KEY)).toBe(true);
    expect(readCachedPrices()!.history.AAPL).toHaveLength(1);
  });

  it('falls back to cache when offline', async () => {
    await loadPrices(okFetch());
    const r = await loadPrices(async () => { throw new TypeError('Failed to fetch'); });
    expect(r).toMatchObject({ fromCache: true, error: 'offline' });
    expect(r.data!.quotes.AAPL.price).toBe(13);
  });

  it('bad_data keeps cache', async () => {
    await loadPrices(okFetch());
    const before = store.map.get(PRICE_CACHE_KEY);
    const r = await loadPrices(async url => (url === HISTORY_CSV_URL ? '<!DOCTYPE html><p>error</p>' : TODAY));
    expect(r.error).toBe('bad_data');
    expect(r.fromCache).toBe(true);
    expect(store.map.get(PRICE_CACHE_KEY)).toBe(before);
  });

  it('a header-only or all-#N/A load keeps the cache', async () => {
    await loadPrices(okFetch());
    const before = store.map.get(PRICE_CACHE_KEY);
    const allNA = TODAY.replace('Apple Inc,12,13,11,14,11.5,20,5', 'Apple Inc,#N/A,#N/A,#N/A,#N/A,#N/A,#N/A,#N/A');
    const r1 = await loadPrices(async url => (url === HISTORY_CSV_URL ? HIST : allNA));
    expect(r1).toMatchObject({ error: 'bad_data', fromCache: true });
    const r2 = await loadPrices(async url => (url === HISTORY_CSV_URL ? 'Date,Ticker,Open,Close\n' : TODAY));
    expect(r2).toMatchObject({ error: 'bad_data', fromCache: true });
    expect(store.map.get(PRICE_CACHE_KEY)).toBe(before);
    expect(r2.data!.quotes.AAPL.price).toBe(13);
  });

  it('returns null data and an error with no cache', async () => {
    const r = await loadPrices(async () => { throw new Error('down'); });
    expect(r).toEqual({ data: null, fromCache: false, error: 'offline' });
  });

  it('concurrent loads keep the newest', async () => {
    let releaseFirst!: () => void;
    const gate = new Promise<void>(res => { releaseFirst = res; });
    const slow = async (url: string) => { await gate; return url === HISTORY_CSV_URL ? HIST : TODAY; };
    const first = loadPrices(slow);            // started first, finishes last
    const second = await loadPrices(okFetch(TODAY2));
    releaseFirst();
    const firstResult = await first;
    expect(second.data!.quotes.AAPL.price).toBe(99);
    expect(firstResult.data!.quotes.AAPL.price).toBe(99); // stale result is replaced by the newest
    expect(readCachedPrices()!.quotes.AAPL.price).toBe(99);
  });

  it('never touches the Butter database key', async () => {
    store.map.set('butter.db.v1', '{"x":1}');
    await loadPrices(okFetch());
    expect(store.map.get('butter.db.v1')).toBe('{"x":1}');
  });

  it('survives storage that fails to write', async () => {
    store.failWrites(true);
    const r = await loadPrices(okFetch());
    expect(r.error).toBeNull();
    expect(r.data!.quotes.AAPL.price).toBe(13);
  });
});

it('preserves the last snapshot on missing symbols, truncated history or invalid prices', async () => {
  const fullHist = HIST + '\n2026-12-17,AAPL,9,10';
  const first = await loadPrices(async url => url === HISTORY_CSV_URL ? fullHist : TODAY);
  for (const [history, today] of [
    [HIST, TODAY2], [fullHist, TODAY.replace('AAPL', 'OTHER')],
    [fullHist, TODAY.replace('12,13', '12,0')], [fullHist, TODAY.replace('12/21', '12/17')],
  ]) {
    const r = await loadPrices(async url => url === HISTORY_CSV_URL ? history : today);
    expect(r).toMatchObject({ error: 'bad_data', fromCache: true, data: first.data });
  }
});

it('ignores a late network failure after a newer successful load', async () => {
  let reject!: (e: Error) => void;
  const pending = new Promise<string>((_, fail) => { reject = fail; });
  const first = loadPrices(() => pending);
  const second = await loadPrices(okFetch());
  reject(new Error('old request'));
  expect(await first).toEqual(second);
});

it('shares mount requests, reuses a recent success and honours manual refresh', async () => {
  const { requestPrices } = await import('./priceLoader');
  const fetcher = vi.fn(okFetch());
  await Promise.all([requestPrices(false, fetcher), requestPrices(false, fetcher)]);
  await requestPrices(false, fetcher);
  expect(fetcher).toHaveBeenCalledTimes(2);
  await requestPrices(true, fetcher);
  expect(fetcher).toHaveBeenCalledTimes(4);
});
