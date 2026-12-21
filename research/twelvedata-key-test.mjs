// v1.9.2 research spike — THROWAWAY. Checks what Twelve Data's FREE plan returns
// for Butter's watchlist, using the user's key from the TWELVEDATA_API_KEY
// GitHub secret. The key is sent in a header and never printed.
const KEY = process.env.TWELVEDATA_API_KEY;
if (!KEY) { console.log('No TWELVEDATA_API_KEY secret set — nothing to test.'); process.exit(0); }
const H = { Authorization: `apikey ${KEY}` };
const wait = s => new Promise(r => setTimeout(r, s * 1000));
async function call(label, path) {
  try {
    const res = await fetch(`https://api.twelvedata.com/${path}`, { headers: H, signal: AbortSignal.timeout(25000) });
    const body = (await res.text()).replace(/\s+/g, ' ');
    const credits = `used=${res.headers.get('api-credits-used')} left=${res.headers.get('api-credits-left')}`;
    console.log(`${label}: HTTP ${res.status} | ${credits} | ${body.slice(0, 600)}`);
  } catch (e) { console.log(`${label}: ERROR ${e}`); }
}
// 8 credits per minute on the free plan: keep each minute's calls within 8 symbols.
await call('quote batch 1', 'quote?symbol=VOO,EWJ,EWY,FXI,EWZ,AAPL,SPCX,GOOGL');
await wait(65);
await call('quote batch 2', 'quote?symbol=META,ANT,TSM,NVDA,JNJ,PLTR');
await wait(65);
await call('history SPCX', 'time_series?symbol=SPCX&interval=1day&outputsize=260');
await call('history ANT', 'time_series?symbol=ANT&interval=1day&outputsize=260');
await call('history VOO', 'time_series?symbol=VOO&interval=1day&outputsize=260');
await call('profile SPCX', 'profile?symbol=SPCX');
await call('profile ANT', 'profile?symbol=ANT');
await call('profile VOO (ETF)', 'profile?symbol=VOO');
await wait(65);
await call('etf summary VOO', 'etfs/world/summary?symbol=VOO');
await call('etf list check EWJ', 'etfs?symbol=EWJ');
await call('usage', 'api_usage');
