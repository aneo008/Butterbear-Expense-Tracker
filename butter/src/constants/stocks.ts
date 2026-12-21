// v1.9.2 Invest — the default watchlist, with short plain descriptions bundled in the
// app (the price sheet only gives names). ETF facts are copied from the issuers' own
// fund pages, fetched 2026-12-21 on GitHub Actions (research/page-fetch.mjs):
//   EWJ "Expense Ratio … 0.49%" · "Benchmark Index MSCI Japan Index (Net)"
//   EWY "Expense Ratio … 0.59%" · "seeks to track an index of South Korean equities"
//   FXI "Expense Ratio … 0.74%" · "Benchmark Index FTSE China 50 Index (Net)"
//   EWZ "Expense Ratio … 0.59%" · "Benchmark Index MSCI Brazil 25/50 Index (Net)"
//   VOO: Vanguard's pages refused the fetch (HTTP 403), so its fee is left out rather
//   than guessed; "S&P 500" is from the fund's name, "Vanguard S&P 500 ETF".
// Company descriptions are general, well-known facts about each business, with the
// company's own site as the place to read more.

export type StockGroup = 'ETFs' | 'Tech' | 'Chips' | 'Healthcare' | 'Defence';
export type StockInfo = {
  ticker: string;
  group: StockGroup;
  displayName: string;
  about: string;
  etf?: { tracks: string; expenseRatio?: string; asOf: string };
  sources: string[];
};
export const STOCK_GROUPS: StockGroup[] = ['ETFs', 'Tech', 'Chips', 'Healthcare', 'Defence'];

export const WATCHLIST: StockInfo[] = [
  { ticker: 'VOO', group: 'ETFs', displayName: 'Vanguard S&P 500 ETF',
    about: 'A fund that holds the companies in the S&P 500, a list of about 500 of the largest US companies. One share spreads your money across all of them.',
    etf: { tracks: 'S&P 500 Index', asOf: '2026-12-21' },
    sources: ['https://investor.vanguard.com/investment-products/etfs/profile/voo'] },
  { ticker: 'EWJ', group: 'ETFs', displayName: 'iShares MSCI Japan ETF',
    about: 'A fund that holds a basket of large and mid-sized Japanese companies, so one share follows the Japanese stock market.',
    etf: { tracks: 'MSCI Japan Index (Net)', expenseRatio: '0.49%', asOf: '2026-12-21' },
    sources: ['https://www.ishares.com/us/products/239665/ishares-msci-japan-etf'] },
  { ticker: 'EWY', group: 'ETFs', displayName: 'iShares MSCI South Korea ETF',
    about: 'A fund that holds a basket of South Korean companies, so one share follows the South Korean stock market.',
    etf: { tracks: 'An index of South Korean equities', expenseRatio: '0.59%', asOf: '2026-12-21' },
    sources: ['https://www.ishares.com/us/products/239681/ishares-msci-south-korea-capped-etf'] },
  { ticker: 'FXI', group: 'ETFs', displayName: 'iShares China Large-Cap ETF',
    about: 'A fund that holds 50 of the largest Chinese companies listed in Hong Kong.',
    etf: { tracks: 'FTSE China 50 Index (Net)', expenseRatio: '0.74%', asOf: '2026-12-21' },
    sources: ['https://www.ishares.com/us/products/239536/ishares-china-largecap-etf'] },
  { ticker: 'EWZ', group: 'ETFs', displayName: 'iShares MSCI Brazil ETF',
    about: 'A fund that holds a basket of large and mid-sized Brazilian companies, so one share follows the Brazilian stock market.',
    etf: { tracks: 'MSCI Brazil 25/50 Index (Net)', expenseRatio: '0.59%', asOf: '2026-12-21' },
    sources: ['https://www.ishares.com/us/products/239612/ishares-msci-brazil-capped-etf'] },
  { ticker: 'AAPL', group: 'Tech', displayName: 'Apple',
    about: 'Makes the iPhone, Mac, iPad and Apple Watch, and sells services such as the App Store, iCloud and Apple Music.',
    sources: ['https://www.apple.com/'] },
  { ticker: 'SPCX', group: 'Tech', displayName: 'SpaceX',
    about: 'Builds and launches rockets and spacecraft, and runs Starlink satellite internet. Listed on Nasdaq in June 2026.',
    sources: ['https://www.spacex.com/'] },
  { ticker: 'GOOGL', group: 'Tech', displayName: 'Alphabet (Google)',
    about: "Google's parent company: Search, YouTube, Android, Google Cloud and other businesses. Most of its money comes from ads.",
    sources: ['https://abc.xyz/'] },
  { ticker: 'META', group: 'Tech', displayName: 'Meta Platforms',
    about: 'Runs Facebook, Instagram and WhatsApp, and makes money mostly from ads. Also builds VR headsets and AI models.',
    sources: ['https://about.meta.com/'] },
  { ticker: 'ANT', group: 'Tech', displayName: 'Anthropic',
    about: 'An AI safety and research company that builds the Claude AI models. Listed on Nasdaq in November 2026.',
    sources: ['https://www.anthropic.com/'] },
  { ticker: 'TSM', group: 'Chips', displayName: 'TSMC',
    about: "Taiwan Semiconductor Manufacturing makes computer chips designed by other companies. It is the world's largest contract chip maker.",
    sources: ['https://www.tsmc.com/'] },
  { ticker: 'NVDA', group: 'Chips', displayName: 'NVIDIA',
    about: 'Designs graphics chips (GPUs) used for gaming and for training and running AI models in data centres.',
    sources: ['https://www.nvidia.com/'] },
  { ticker: 'JNJ', group: 'Healthcare', displayName: 'Johnson & Johnson',
    about: 'A healthcare company that makes prescription medicines and medical devices.',
    sources: ['https://www.jnj.com/'] },
  { ticker: 'PLTR', group: 'Defence', displayName: 'Palantir',
    about: 'Makes data-analysis software used by governments, including defence and intelligence agencies, and by large companies.',
    sources: ['https://www.palantir.com/'] },
];

export function stockInfo(ticker: string): StockInfo | undefined {
  return WATCHLIST.find(s => s.ticker === ticker.toUpperCase());
}
