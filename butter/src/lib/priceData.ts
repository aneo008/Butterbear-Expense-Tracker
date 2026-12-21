// v1.9.2 Invest prices — pure parsing of the owner's published Google Sheet CSVs
// (History: one row per ticker per day; Today: GOOGLEFINANCE quotes) and the
// daily bar series the chart draws. No fetching or storage here (priceLoader.ts).

export type DayBar = { date: string; open: number; close: number }; // date yyyy-mm-dd
export type Quote = {
  ticker: string;
  name: string;
  open: number | null;
  price: number | null;
  prevClose: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  high52: number | null;
  low52: number | null;
  tradeDate: string | null; // yyyy-mm-dd, New York
  tradeTime: string | null; // HH:mm, New York
};
export type PriceSnapshot = { history: Record<string, DayBar[]>; quotes: Record<string, Quote>; fetchedAt: string };

/** Minimal RFC 4180 reader: quoted fields, "" escapes, commas/newlines in quotes, \r\n. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

/** True when the body starts with the expected header (an error page or a wrong tab gives false). */
export function looksLikeCsv(text: string, header: string): boolean {
  const first = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0].trim();
  return first === header;
}

function num(cell: string | undefined): number | null {
  if (cell === undefined) return null;
  const t = cell.trim();
  if (t === '' || t.startsWith('#')) return null;
  const n = Number(t.replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function parseHistory(text: string): Record<string, DayBar[]> {
  // One bar per ticker per date: if the sheet ever holds a duplicate row, the last wins.
  const byTicker: Record<string, Map<string, DayBar>> = {};
  for (const r of parseCsv(text).slice(1)) {
    const [date, ticker, o, c] = r.map(s => (s ?? '').trim());
    const open = num(o);
    const close = num(c);
    if (!ISO.test(date) || !ticker || open === null || close === null) continue;
    (byTicker[ticker] ??= new Map()).set(date, { date, open, close });
  }
  const out: Record<string, DayBar[]> = {};
  for (const [t, m] of Object.entries(byTicker)) {
    out[t] = [...m.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }
  return out;
}

/** '12/21/2026 12:14:08' → ['2026-12-21', '12:14']. */
function tradeParts(cell: string | undefined): [string | null, string | null] {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec((cell ?? '').trim());
  if (!m) return [null, null];
  const pad = (s: string) => s.padStart(2, '0');
  return [`${m[3]}-${pad(m[1])}-${pad(m[2])}`, m[4] ? `${pad(m[4])}:${m[5]}` : null];
}

export function parseToday(text: string): Record<string, Quote> {
  const out: Record<string, Quote> = {};
  for (const r of parseCsv(text).slice(1)) {
    const ticker = (r[0] ?? '').trim();
    if (!ticker) continue;
    const name = (r[1] ?? '').trim();
    const [tradeDate, tradeTime] = tradeParts(r[9]);
    out[ticker] = {
      ticker,
      name: name.startsWith('#') ? '' : name,
      open: num(r[2]),
      price: num(r[3]),
      prevClose: num(r[4]),
      dayHigh: num(r[5]),
      dayLow: num(r[6]),
      high52: num(r[7]),
      low52: num(r[8]),
      tradeDate,
      tradeTime,
    };
  }
  return out;
}

/** History bars plus today's bar (open → latest price) when it is newer than the last one. */
export function seriesFor(ticker: string, snap: PriceSnapshot): DayBar[] {
  const bars = [...(snap.history[ticker] ?? [])];
  const q = snap.quotes[ticker];
  if (q && q.tradeDate && q.open !== null && q.price !== null) {
    const last = bars.at(-1);
    if (!last || q.tradeDate > last.date) bars.push({ date: q.tradeDate, open: q.open, close: q.price });
  }
  return bars;
}

export function dayChange(q: Quote): { abs: number; pct: number } | null {
  if (q.price === null || q.prevClose === null || q.prevClose === 0) return null;
  const abs = q.price - q.prevClose;
  return { abs: Math.round(abs * 100) / 100, pct: abs / q.prevClose };
}
