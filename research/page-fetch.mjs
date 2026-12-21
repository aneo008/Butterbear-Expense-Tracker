// v1.9.2 research spike — THROWAWAY. Fetches official pricing / terms pages on
// GitHub's servers (the dev sandbox can't reach them) and prints the passages
// around fee and licensing keywords, so they can be quoted word for word.
const PAGES = [
  // Brokers (US stocks, Singapore entities)
  ['tiger-fees', 'https://www.itiger.com/sg/commissions/fees/stocks_etf', 'fee'],
  ['tiger-commissions', 'https://www.itiger.com/sg/commissions', 'fee'],
  ['moomoo-us-fees', 'https://www.moomoo.com/sg/support/topic5_76?lang=en-us', 'fee'],
  ['moomoo-pricing', 'https://www.moomoo.com/sg/pricing', 'fee'],
  ['moomoo-learn-fees', 'https://www.moomoo.com/sg/learn/moomoo-singapore-fees-and-pricing', 'fee'],
  // Price data: terms
  ['alphavantage-terms', 'https://www.alphavantage.co/terms_of_service/', 'terms'],
  ['finnhub-terms', 'https://finnhub.io/terms-of-service', 'terms'],
  ['finnhub-pricing', 'https://finnhub.io/pricing', 'terms'],
  ['twelvedata-terms', 'https://twelvedata.com/terms', 'terms'],
  ['twelvedata-pricing', 'https://twelvedata.com/pricing.md', 'terms'],
  ['twelvedata-usage', 'https://support.twelvedata.com/en/articles/18932660-how-you-can-use-the-data', 'terms'],
  ['tiingo-appendix', 'https://www.tiingo.com/documentation/appendix/developers', 'terms'],
  ['fmp-public-app', 'https://site.financialmodelingprep.com/insights/platform/can-you-use-fmp-data-in-a-public-app-website-or-client-dashboard', 'terms'],
  ['fmp-terms', 'https://site.financialmodelingprep.com/terms-of-service', 'terms'],
  ['polygon-terms', 'https://polygon.io/terms', 'terms'],
  ['eodhd-terms', 'https://eodhd.com/financial-apis/terms-conditions', 'terms'],
  ['yahoo-api-terms', 'https://legal.yahoo.com/us/en/yahoo/terms/product-atos/apiforydn/index.html', 'terms'],
  // FX
  ['frankfurter-docs', 'https://frankfurter.dev/', 'terms'],
  ['ecb-reference-rates', 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html', 'terms'],
  ['ecb-disclaimer', 'https://www.ecb.europa.eu/services/disclaimer/html/index.en.html', 'terms'],
];
const KEYS = {
  fee: /commission|platform fee|minimum|min\.|fraction|conver|currency|custody|inactiv|withdraw|transfer|settlement|SEC fee|FINRA|TAF|0\.99|per share|per order|trade value/gi,
  terms: /redistribut|display|commercial|personal use|non-commercial|attribut|publish|third part|end user|internal use|free plan|basic plan|licen[cs]e|reuse|re-use|copyright|source is acknowledged/gi,
};
const toText = html => html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'")
  .replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/\s+/g, ' ').trim();

for (const [id, url, kind] of PAGES) {
  let status = 0, text = '';
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (research fetch)', 'Accept-Language': 'en' }, signal: AbortSignal.timeout(25000), redirect: 'follow' });
    status = res.status;
    text = toText(await res.text());
  } catch (e) { text = String(e); }
  console.log(`\n===== ${id} | HTTP ${status} | ${url} | ${text.length} chars`);
  const re = KEYS[kind]; const spans = []; let m;
  while ((m = re.exec(text))) spans.push([Math.max(0, m.index - 260), Math.min(text.length, m.index + 260)]);
  const merged = [];
  for (const s of spans) { const l = merged.at(-1); if (l && s[0] <= l[1]) l[1] = Math.max(l[1], s[1]); else merged.push([...s]); }
  let out = merged.map(([a, b]) => '… ' + text.slice(a, b) + ' …').join('\n');
  if (!out) out = '(no keyword hits) ' + text.slice(0, 400);
  console.log(out.slice(0, 7000));
  await new Promise(r => setTimeout(r, 1000));
}
