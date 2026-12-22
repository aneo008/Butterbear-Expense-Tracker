// v1.9.3 Invest prices — display helpers (pure).
import { PriceSnapshot, Quote, dayChange } from './priceData';
import { formatReleaseDate } from './changelog';

/** "Prices as of 21 Dec 2026, 12:14 New York" from the newest quote, or null. */
export function pricesAsOf(data: PriceSnapshot | null): string | null {
  if (!data) return null;
  let best: Quote | null = null;
  for (const q of Object.values(data.quotes)) {
    if (!q.tradeDate) continue;
    const key = `${q.tradeDate} ${q.tradeTime ?? ''}`;
    if (!best || key > `${best.tradeDate} ${best.tradeTime ?? ''}`) best = q;
  }
  if (!best?.tradeDate) return null;
  return `Prices as of ${formatReleaseDate(best.tradeDate)}${best.tradeTime ? `, ${best.tradeTime}` : ''} New York`;
}

export function formatChange(q: Quote | undefined): { text: string; up: boolean } | null {
  const c = q ? dayChange(q) : null;
  if (!c) return null;
  const sign = c.abs >= 0 ? '+' : '−';
  return { text: `${sign}${Math.abs(c.abs).toFixed(2)} (${sign}${Math.abs(c.pct * 100).toFixed(1)}%)`, up: c.abs >= 0 };
}

