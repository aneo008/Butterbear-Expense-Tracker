// v1.9.2 Invest prices — fetch the owner's published Google Sheet CSVs and keep the
// last good copy on this device. The cache is its own storage entry: not part of
// the Butter database (butter.db.v1), backups or the dev sandbox. Storage errors are
// swallowed (prices are a convenience; the app must never fail because of them).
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
  const res = await fetch(url, { cache: 'no-store' }); // follows Google's redirect to googleusercontent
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
    const cached = readCachedPrices() ?? latest;
    return cached ? { data: cached, fromCache: true, error } : { data: null, fromCache: false, error };
  };
  let historyText: string, todayText: string;
  try {
    [historyText, todayText] = await Promise.all([fetchText(HISTORY_CSV_URL), fetchText(TODAY_CSV_URL)]);
  } catch {
    return fallback('offline');
  }
  if (!looksLikeCsv(historyText, HISTORY_HEADER) || !looksLikeCsv(todayText, TODAY_HEADER)) return fallback('bad_data');

  if (id < savedId) {
    const newer = readCachedPrices() ?? latest;
    if (newer) return { data: newer, fromCache: false, error: null };
  }
  const snap: PriceSnapshot = { history: parseHistory(historyText), quotes: parseToday(todayText), fetchedAt: new Date().toISOString() };
  // A well-formed but empty sheet (header only, or GOOGLEFINANCE briefly returning #N/A
  // for every row) must not replace good saved prices.
  const hasHistory = Object.keys(snap.history).length > 0;
  const hasPrice = Object.values(snap.quotes).some(q => q.price !== null);
  if (!hasHistory || !hasPrice) return fallback('bad_data');
  savedId = id;
  latest = snap;
  writeCache(snap);
  return { data: snap, fromCache: false, error: null };
}
