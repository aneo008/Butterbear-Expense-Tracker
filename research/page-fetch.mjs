// v1.9.2 research spike — THROWAWAY. Fetches official pricing / terms pages on
// GitHub's servers (the dev sandbox can't reach them) and prints the passages
// around fee and licensing keywords, so they can be quoted word for word.
const PAGES = [
  ['voo', 'https://investor.vanguard.com/investment-products/etfs/profile/voo', 'etf'],
  ['voo-advisors', 'https://advisors.vanguard.com/investments/products/voo/vanguard-sp-500-etf', 'etf'],
  ['ewj', 'https://www.ishares.com/us/products/239665/ishares-msci-japan-etf', 'etf'],
  ['ewy', 'https://www.ishares.com/us/products/239681/ishares-msci-south-korea-capped-etf', 'etf'],
  ['fxi', 'https://www.ishares.com/us/products/239536/ishares-china-largecap-etf', 'etf'],
  ['ewz', 'https://www.ishares.com/us/products/239612/ishares-msci-brazil-capped-etf', 'etf'],
];
const KEYS = {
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
  console.log(out.slice(0, 7000));
  await new Promise(r => setTimeout(r, 1000));
}
