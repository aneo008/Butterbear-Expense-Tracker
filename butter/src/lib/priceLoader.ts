// v1.9.3 Invest prices — fetch the owner's published Google Sheet CSVs and keep the
// last good copy on this device. The cache is its own storage entry: not part of
// the Butter database (butter.db.v1), backups or the dev sandbox. Storage errors are
// swallowed (prices are a convenience; the app must never fail because of them).
import { WATCHLIST } from '../constants/stocks';
import { PriceSnapshot, looksLikeCsv, parseHistory, parseToday } from './priceData';

export const PRICE_CACHE_KEY = 'butter.prices.v1';
const SHEET = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRO6CoyX9X2a1woZcaxN171Nq7TuQLW1bGmCTRLGn6CfOLRMDHCNUThZlaIRW__rbR39DUiHZQXtXpD/pub';
export const HISTORY_CSV_URL = `${SHEET}?gid=1002213954&single=true&output=csv`;
export const TODAY_CSV_URL = `${SHEET}?gid=1&single=true&output=csv`;
const HISTORY_HEADER = 'Date,Ticker,Open,Close';
const TODAY_HEADER = 'Ticker,Name,Open,Price,Prev close,Day high,Day low,52-week high,52-week low,Trade time';

export type LoadResult = { data: PriceSnapshot | null; fromCache: boolean; error: 'offline' | 'bad_data' | null };

function storage(): Storage | null {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

export function readCachedPrices(): PriceSnapshot | null {
  try {
    const raw = storage()?.getItem(PRICE_CACHE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && v.history && v.quotes ? (v as PriceSnapshot) : null;
  } catch { return null; }
}

function writeCache(snap: PriceSnapshot): void {
  try { storage()?.setItem(PRICE_CACHE_KEY, JSON.stringify(snap)); } catch { /* full or blocked: keep going */ }
}

async function defaultFetch(url: string): Promise<string> {
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout?.(15_000) }); // follows Google's redirect to googleusercontent
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

// Requests are numbered as they start; a request that finishes after a newer one has
// already been saved returns the newer data instead of overwriting it.
let started = 0;
let savedId = 0;
let latest: PriceSnapshot | null = null;

export async function loadPrices(fetchText: (url: string) => Promise<string> = defaultFetch): Promise<LoadResult> {
  const id = ++started;
  const fallback = (error: 'offline' | 'bad_data'): LoadResult => {
    if (id < savedId && latest) return { data: latest, fromCache: false, error: null };
    const cached = latest ?? readCachedPrices();
    return cached ? { data: cached, fromCache: true, error } : { data: null, fromCache: false, error };
  };
  let historyText: string, todayText: string;
  try {
    [historyText, todayText] = await Promise.all([fetchText(HISTORY_CSV_URL), fetchText(TODAY_CSV_URL)]);
  } catch {
    return fallback('offline');
  }
  if (!looksLikeCsv(historyText, HISTORY_HEADER) || !looksLikeCsv(todayText, TODAY_HEADER)) return fallback('bad_data');

  if (id < savedId && latest) return { data: latest, fromCache: false, error: null };
  const snap: PriceSnapshot = { history: parseHistory(historyText), quotes: parseToday(todayText), fetchedAt: new Date().toISOString() };
  // A truncated export may still have valid headers and plausible prices.
  // Don't let it displace complete charts or regress a quote's session.
  const previous = latest ?? readCachedPrices();
  for (const { ticker } of WATCHLIST) {
    const bars = snap.history[ticker];
    const q = snap.quotes[ticker];
    const oldBars = previous?.history[ticker];
    const oldQuote = previous?.quotes[ticker];
    if (!bars?.length || bars.some(b => b.open <= 0 || b.close <= 0) ||
        !q?.tradeDate || q.price === null || q.price <= 0 ||
        q.tradeDate < bars[bars.length - 1].date ||
        (oldQuote?.tradeDate && q.tradeDate < oldQuote.tradeDate)) {
      return fallback('bad_data');
    }
    if (Array.isArray(oldBars) && oldBars.length) {
      const dates = new Set(bars.map(b => b.date));
      if (oldBars.some(b => !dates.has(b.date))) return fallback('bad_data');
    }
  }
  savedId = id;
  latest = snap;
  writeCache(snap);
  return { data: snap, fromCache: false, error: null };
}

// Share a single download across screens. Only reuse a successful, recent
// in-session load. Manual refresh bypasses the age check.
let pending: Promise<LoadResult> | null = null;
let reusableUntil = 0;

export function requestPrices(force = false, fetchText = defaultFetch): Promise<LoadResult> {
  if (pending) return pending;
  if (!force && latest && Date.now() < reusableUntil) {
    return Promise.resolve({ data: latest, fromCache: false, error: null });
  }
  reusableUntil = 0;
  pending = loadPrices(fetchText).then(result => {
    if (!result.error) reusableUntil = Date.now() + 60_000;
    return result;
  }).finally(() => { pending = null; });
  return pending;
}
