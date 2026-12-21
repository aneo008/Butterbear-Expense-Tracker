// v1.9.2 research spike — THROWAWAY. Fetches official pricing / terms pages on
// GitHub's servers (the dev sandbox can't reach them) and prints the passages
// around fee and licensing keywords, so they can be quoted word for word.
const PAGES = [
  ['tiger-fx', 'https://www.itiger.com/sg/help/detail/currency-conversion', 'fee'],
  ['tiger-auto-fx', 'https://www.itiger.com/sg/help/detail/cash-auto-currency-conversion', 'fee'],
  ['tiger-fx-old', 'https://tigerbrokers.com.sg/help/detail/currency-exchange', 'fee'],
  ['moomoo-fx', 'https://www.moomoo.com/sg/support/topic5_407?lang=en-us', 'fee'],
  ['moomoo-fees-368', 'https://www.moomoo.com/sg/support/topic5_368?lang=en-us', 'fee'],
  ['alphavantage-terms', 'https://www.alphavantage.co/terms_of_service/', 'terms'],
  ['twelvedata-business', 'https://twelvedata.com/pricing-business.md', 'terms'],
  ['twelvedata-attribution', 'https://support.twelvedata.com/en/articles/12647398-attribution-rules', 'terms'],
  ['tradingview-widget-faq', 'https://www.tradingview.com/widget-docs/faq/general.md', 'terms'],
  ['tradingview-policies', 'https://www.tradingview.com/policies/', 'terms'],
  ['iex-market-data', 'https://iextrading.com/trading/market-data/', 'terms'],
  ['massive-pricing', 'https://massive.com/pricing', 'terms'],
];
const KEYS = {
  fee: /spread|exchange rate|rate|platform fee|minimum|min\.|fraction|conver|currency|custody|inactiv|withdraw|transfer|settlement|SEC fee|FINRA|TAF|0\.99|per share|per order|trade value/gi,
  terms: /redistribut|display|commercial|personal use|non-commercial|attribut|publish|third part|end user|internal use|free plan|basic plan|licen[cs]e|reuse|re-use|source is acknowledged|widget|you may not|you shall not|grant|per month|\/month/gi,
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
