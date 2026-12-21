// v1.9.2 research spike — THROWAWAY. Fetches official pricing / terms pages on
// GitHub's servers (the dev sandbox can't reach them) and prints the passages
// around fee and licensing keywords, so they can be quoted word for word.
const PAGES = [
  ['ig-stocks', 'https://www.investor.gov/introduction-investing/investing-basics/investment-products/stocks', 'learn'],
  ['ig-etfs', 'https://www.investor.gov/introduction-investing/investing-basics/investment-products/mutual-funds-and-exchange-traded-1', 'learn'],
  ['ig-etf-glossary', 'https://www.investor.gov/introduction-investing/investing-basics/glossary/exchange-traded-funds-etfs', 'learn'],
  ['ms-what-is-investing', 'https://www.moneysense.gov.sg/investments/what-is-investing/', 'learn'],
];
const KEYS = {
  learn: /share|stock|ownership|own a|exchange-traded|ETF|index|basket|diversif|dividend|volatil|price/gi,
  etf: /expense ratio|net expense|benchmark|seeks to track|tracks the|index fund|underlying index/gi,
  fee: /spread|exchange rate|rate|platform fee|minimum|min\.|fraction|conver|currency|custody|inactiv|withdraw|transfer|settlement|SEC fee|FINRA|TAF|0\.99|per share|per order|trade value/gi,
  terms: /informational purposes|delayed|not for trading|scrap|automated|robot|spider|crawl|financial data|market data|stock|quotes|redistribut|display|commercial|personal use|non-commercial|attribut|publish|third part|end user|internal use|free plan|basic plan|licen[cs]e|reuse|re-use|source is acknowledged|widget|you may not|you shall not|grant|per month|\/month/gi,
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
  console.log(kind === 'learn' ? text.slice(0, 20000) : out.slice(0, 7000));
  await new Promise(r => setTimeout(r, 1000));
}
