// THROWAWAY (v1.9.5 fee research): prints official page text from a GitHub runner.
const P = [
  ['tiger-fx', 'https://www.itiger.com/sg/help/detail/currency-conversion'],
  ['tiger-autofx', 'https://www.itiger.com/sg/help/detail/cash-auto-currency-conversion'],
  ['tiger-custody', 'https://www.itiger.com/sg/help/detail/42026548'],
  ['tiger-other', 'https://www.itiger.com/sg/commissions/other'],
  ['moomoo-withdraw', 'https://www.moomoo.com/sg/support/topic5_813?lang=en-us'],
  ['moomoo-654', 'https://www.moomoo.com/sg/support/topic5_654?lang=en-us'],
  ['moomoo-957', 'https://www.moomoo.com/sg/support/topic5_957?lang=en-us'],
  ['moomoo-pricing', 'https://www.moomoo.com/sg/events/broker-about/pricing?lang=en-us'],
  ['nyse-hours', 'https://www.nyse.com/markets/hours-calendars'],
];
const text = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, ' ');
await Promise.all(P.map(async ([id, u]) => {
  let out; try { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en' }, signal: AbortSignal.timeout(25000) }); out = `HTTP ${r.status} | ${text(await r.text())}`; } catch (e) { out = String(e); }
  console.log(`@@@${id}@@@${out.slice(0, 60000)}`);
}));
