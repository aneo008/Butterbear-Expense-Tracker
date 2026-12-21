// v1.9.2 research spike — THROWAWAY. Not part of the app or the deploy.
// Runs on GitHub's servers (the dev sandbox can't reach finance sites) to see
// which free, keyless sources can supply what the daily prices job needs:
// last close + date, open, previous close, day range, ~1 year of daily closes,
// and the USD/SGD rate. It checks technical feasibility only; terms of use are
// researched separately. A handful of requests per source, once.
const TICKERS = ['VOO', 'EWJ', 'EWY', 'FXI', 'EWZ', 'AAPL', 'SPCX', 'GOOGL', 'META', 'ANT', 'TSM', 'NVDA', 'JNJ', 'PLTR'];
const UA = { 'User-Agent': 'Mozilla/5.0 (research probe)' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url) {
  try {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
    return { status: res.status, text: await res.text() };
  } catch (e) {
    return { status: 0, text: String(e) };
  }
}

const sources = {
  // Stooq: daily OHLC CSV, no key.
  async stooq(t) {
    const r = await get(`https://stooq.com/q/d/l/?s=${t.toLowerCase()}.us&i=d`);
    const rows = r.text.trim().split('\n').slice(1).filter(l => /^\d{4}-/.test(l));
    const last = rows.at(-1)?.split(',');
    return { status: r.status, days: rows.length, last: last ? `${last[0]} close ${last[4]}` : r.text.slice(0, 80) };
  },
  // Yahoo chart endpoint (unofficial), no key.
  async yahoo(t) {
    const r = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${t}?range=1y&interval=1d`);
    try {
      const res = JSON.parse(r.text).chart.result[0];
      const closes = res.indicators.quote[0].close.filter(x => x != null);
      const ts = res.timestamp.at(-1);
      return { status: r.status, days: closes.length, last: `${new Date(ts * 1000).toISOString().slice(0, 10)} close ${closes.at(-1)}`, name: res.meta.longName ?? res.meta.shortName ?? null };
    } catch {
      return { status: r.status, days: 0, last: r.text.slice(0, 80) };
    }
  },
};

const fx = {
  // Frankfurter (ECB reference rates), no key.
  frankfurter: 'https://api.frankfurter.app/latest?from=USD&to=SGD',
  // Frankfurter history, for an FX chart.
  frankfurterYear: `https://api.frankfurter.app/${new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10)}..?from=USD&to=SGD`,
};

const lines = ['# Price probe', '', `Run at ${new Date().toISOString()}`, ''];
for (const [name, fn] of Object.entries(sources)) {
  lines.push(`## ${name}`, '', '| Ticker | HTTP | Days of history | Latest | Name |', '|---|---|---|---|---|');
  for (const t of TICKERS) {
    const r = await fn(t);
    lines.push(`| ${t} | ${r.status} | ${r.days} | ${String(r.last).replace(/\|/g, '/')} | ${r.name ?? ''} |`);
    await sleep(1500);
  }
  lines.push('');
}
lines.push('## FX (USD → SGD)', '');
for (const [name, url] of Object.entries(fx)) {
  const r = await get(url);
  let summary = r.text.slice(0, 160);
  try {
    const j = JSON.parse(r.text);
    summary = j.rates?.SGD != null ? `${j.date}: 1 USD = ${j.rates.SGD} SGD` : `${Object.keys(j.rates ?? {}).length} days, ${j.start_date}..${j.end_date}`;
  } catch {}
  lines.push(`- **${name}** — HTTP ${r.status} — ${summary}`);
}
const out = lines.join('\n');
console.log(out);
if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFileSync } = await import('node:fs');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, out + '\n');
}
