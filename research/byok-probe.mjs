// v1.9.2 research spike — THROWAWAY. For a bring-your-own-key design the user's
// BROWSER calls the data API directly, so the API must send CORS headers. This
// checks each candidate's CORS response (with an Origin header, as a browser
// would) and, where a public demo key exists, what the free endpoints return.
const ORIGIN = 'https://aneo008.github.io';
const CHECKS = [
  ['twelvedata quote (demo key)', 'https://api.twelvedata.com/quote?symbol=AAPL&apikey=demo'],
  ['twelvedata time_series (demo key)', 'https://api.twelvedata.com/time_series?symbol=AAPL&interval=1day&outputsize=260&apikey=demo'],
  ['twelvedata profile (demo key)', 'https://api.twelvedata.com/profile?symbol=AAPL&apikey=demo'],
  ['twelvedata quote VOO (demo key)', 'https://api.twelvedata.com/quote?symbol=VOO&apikey=demo'],
  ['finnhub quote (no key)', 'https://finnhub.io/api/v1/quote?symbol=AAPL'],
  ['alphavantage daily (demo key)', 'https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=IBM&apikey=demo'],
  ['alphavantage overview (demo key)', 'https://www.alphavantage.co/query?function=OVERVIEW&symbol=IBM&apikey=demo'],
  ['tiingo daily (no key)', 'https://api.tiingo.com/tiingo/daily/aapl/prices'],
  ['frankfurter (FX)', 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=SGD'],
];
for (const [name, url] of CHECKS) {
  let line;
  try {
    const pre = await fetch(url, { method: 'OPTIONS', headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'GET' }, signal: AbortSignal.timeout(20000) });
    const res = await fetch(url, { headers: { Origin: ORIGIN }, signal: AbortSignal.timeout(20000) });
    const body = (await res.text()).replace(/\s+/g, ' ');
    line = `${name}: HTTP ${res.status} | ACAO=${res.headers.get('access-control-allow-origin')} | preflight ${pre.status} ACAO=${pre.headers.get('access-control-allow-origin')} | ${body.slice(0, 260)}`;
  } catch (e) { line = `${name}: ERROR ${e}`; }
  console.log(line);
  await new Promise(r => setTimeout(r, 1500));
}
