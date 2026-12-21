// One-time backfill for the user's own price sheet (user's decision, 2026-12-21,
// aware Yahoo's terms forbid automated collection). THROWAWAY: prints one year of
// daily open/close per ticker as CSV lines prefixed "CSV," for extraction.
const TICKERS = ['VOO', 'EWJ', 'EWY', 'FXI', 'EWZ', 'AAPL', 'SPCX', 'GOOGL', 'META', 'ANT', 'TSM', 'NVDA', 'JNJ', 'PLTR'];
const r2 = x => Math.round(x * 100) / 100;
for (const t of TICKERS) {
  const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${t}?range=1y&interval=1d`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const j = await res.json();
  const r = j.chart.result[0];
  const tz = r.meta.exchangeTimezoneName;
  const q = r.indicators.quote[0];
  let n = 0;
  r.timestamp.forEach((ts, i) => {
    if (q.open[i] == null || q.close[i] == null) return;
    const date = new Date(ts * 1000).toLocaleDateString('en-CA', { timeZone: tz });
    console.log(`CSV,${date},${t},${r2(q.open[i])},${r2(q.close[i])}`);
    n++;
  });
  console.error(`${t}: ${n} days`);
  await new Promise(s => setTimeout(s, 1500));
}
