// v1.9.2 Invest — the default watchlist, with short plain descriptions bundled in the
// app (the price sheet only gives names). ETF facts are copied from the issuers' own
// fund pages, fetched 2026-12-21 on GitHub Actions (research/page-fetch.mjs):
//   EWJ "Expense Ratio … 0.49%" · "Benchmark Index MSCI Japan Index (Net)"
//   EWY "Expense Ratio … 0.59%" · "seeks to track an index of South Korean equities"
//   FXI "Expense Ratio … 0.74%" · "Benchmark Index FTSE China 50 Index (Net)"
//   EWZ "Expense Ratio … 0.59%" · "Benchmark Index MSCI Brazil 25/50 Index (Net)"
// 2026-12-22 research readback: Vanguard fact sheet F0968 confirms S&P 500 Index
// and 0.03% (fee dated 2026-04-28). Payouts below reflect regular company dividends
// or ETF distributions at review time. Each entry cites the issuer or filing.
export type StockGroup = 'ETFs' | 'Tech' | 'Chips' | 'Healthcare' | 'Defence';
export type StockInfo = {
  ticker: string;
  group: StockGroup;
  displayName: string;
  about: string;
  regularPayout: boolean;
  etf?: { tracks: string; expenseRatio?: string; asOf: string };
  sources: string[];
};
export const STOCK_GROUPS: StockGroup[] = ['ETFs', 'Tech', 'Chips', 'Healthcare', 'Defence'];

export const WATCHLIST: StockInfo[] = [
  { ticker: 'VOO', group: 'ETFs', displayName: 'Vanguard S&P 500 ETF',
    regularPayout: true,
    about: 'A fund that tracks the S&P 500, an index of 500 leading US companies. One share spreads your money across those companies.',
    etf: { tracks: 'S&P 500 Index', expenseRatio: '0.03%', asOf: '2026-04-28' },
    sources: ['https://workplace.vanguard.com/assets/corp/fund_communications/pdf_publish/us-products/fact-sheet/F0968.pdf'] },
  { ticker: 'EWJ', group: 'ETFs', displayName: 'iShares MSCI Japan ETF',
    regularPayout: true,
    about: 'A fund that tracks an index of large and mid-sized Japanese companies. One share spreads your money across many of them.',
    etf: { tracks: 'MSCI Japan Index (Net)', expenseRatio: '0.49%', asOf: '2026-12-21' },
    sources: ['https://www.ishares.com/us/products/239665/ishares-msci-japan-etf'] },
  { ticker: 'EWY', group: 'ETFs', displayName: 'iShares MSCI South Korea ETF',
    regularPayout: true,
    about: 'A fund that tracks an index of South Korean companies. One share spreads your money across many of them.',
    etf: { tracks: 'An index of South Korean equities', expenseRatio: '0.59%', asOf: '2026-12-21' },
    sources: ['https://www.ishares.com/us/products/239681/ishares-msci-south-korea-capped-etf'] },
  { ticker: 'FXI', group: 'ETFs', displayName: 'iShares China Large-Cap ETF',
    // https://www.ishares.com/us/products/239536/ishares-china-large-cap-etf-fxi
    regularPayout: true,
    about: 'A fund that holds 50 of the largest Chinese companies listed in Hong Kong.',
    etf: { tracks: 'FTSE China 50 Index (Net)', expenseRatio: '0.74%', asOf: '2026-12-21' },
    sources: ['https://www.ishares.com/us/products/239536/ishares-china-largecap-etf'] },
  { ticker: 'EWZ', group: 'ETFs', displayName: 'iShares MSCI Brazil ETF',
    regularPayout: true,
    about: 'A fund that tracks an index of large and mid-sized Brazilian companies. One share spreads your money across many of them.',
    etf: { tracks: 'MSCI Brazil 25/50 Index (Net)', expenseRatio: '0.59%', asOf: '2026-12-21' },
    sources: ['https://www.ishares.com/us/products/239612/ishares-msci-brazil-capped-etf'] },
  { ticker: 'AAPL', group: 'Tech', displayName: 'Apple',
    // https://investor.apple.com/dividend-history/
    regularPayout: true,
    about: 'Makes the iPhone, Mac, iPad and Apple Watch, and sells services such as the App Store, iCloud and Apple Music.',
    sources: ['https://www.apple.com/'] },
  { ticker: 'SPCX', group: 'Tech', displayName: 'SpaceX',
    // https://www.sec.gov/Archives/edgar/data/1181412/000162828026042639/spaceexplorationtechnologi.htm
    regularPayout: false,
    about: 'Builds and launches rockets and spacecraft, and runs Starlink satellite internet. Listed on Nasdaq in June 2026.',
    sources: ['https://www.spacex.com/'] },
  { ticker: 'GOOGL', group: 'Tech', displayName: 'Alphabet (Google)',
    // https://www.sec.gov/Archives/edgar/data/1652044/000165204426000084/goog-20260930.htm
    regularPayout: true,
    about: "Google's parent company: Search, YouTube, Android, Google Cloud and other businesses. Most of its money comes from ads.",
    sources: ['https://abc.xyz/'] },
  { ticker: 'META', group: 'Tech', displayName: 'Meta Platforms',
    // https://investor.atmeta.com/investor-news/press-release-details/2026/Meta-Announces-Quarterly-Cash-Dividend-f5cb64357/default.aspx
    regularPayout: true,
    about: 'Runs Facebook, Instagram and WhatsApp, and makes money mostly from ads. Also builds VR headsets and AI models.',
    sources: ['https://about.meta.com/'] },
  { ticker: 'ANT', group: 'Tech', displayName: 'Anthropic',
    // https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm
    regularPayout: false,
    about: 'An AI safety and research company that builds the Claude AI models. Listed on Nasdaq in November 2026.',
    sources: ['https://www.anthropic.com/'] },
  { ticker: 'TSM', group: 'Chips', displayName: 'TSMC',
    // https://investor.tsmc.com/english/faq
    regularPayout: true,
    about: "Taiwan Semiconductor Manufacturing makes computer chips designed by other companies. It is the world's largest contract chip maker.",
    sources: ['https://www.tsmc.com/'] },
  { ticker: 'NVDA', group: 'Chips', displayName: 'NVIDIA',
    // https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/default.aspx
    regularPayout: true,
    about: 'Designs graphics chips (GPUs) used for gaming and for training and running AI models in data centres.',
    sources: ['https://www.nvidia.com/'] },
  { ticker: 'JNJ', group: 'Healthcare', displayName: 'Johnson & Johnson',
    // https://www.jnj.com/media-center/press-releases/johnson-johnson-announces-quarterly-dividend-for-fourth-quarter-2026
    regularPayout: true,
    about: 'A healthcare company that makes prescription medicines and medical devices.',
    sources: ['https://www.jnj.com/'] },
  { ticker: 'PLTR', group: 'Defence', displayName: 'Palantir',
    // https://www.sec.gov/Archives/edgar/data/1321655/000132165526000021/fy2025palantirars.pdf
    regularPayout: false,
    about: 'Makes data-analysis software used by governments, including defence and intelligence agencies, and by large companies.',
    sources: ['https://www.palantir.com/'] },
];

export function stockInfo(ticker: string): StockInfo | undefined {
  return WATCHLIST.find(s => s.ticker === ticker.toUpperCase());
}
