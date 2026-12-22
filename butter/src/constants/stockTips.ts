// v1.9.3: the "what is this?" tips on the stock page. Plain words, no advice.
export type TipKey = 'price' | 'change' | 'open' | 'prevClose' | 'dayRange' | 'range52' | 'tracks' | 'expenseRatio' | 'chart';

export const STOCK_TIPS: Record<TipKey, { title: string; body: string }> = {
  price: { title: 'Price', body: 'The latest price one share traded at, in US dollars. Quotes may be delayed. Check the time shown for this stock.' },
  change: { title: 'Price change', body: "The latest price compared with the previous close supplied by Google Finance, in dollars and as a percentage." },
  open: { title: 'Open', body: 'The opening price for the trading day shown.' },
  prevClose: { title: 'Previous close', body: 'Google Finance may adjust the previous close for a dividend. The chart keeps the original closing price for that day.' },
  dayRange: { title: 'Day range', body: "The lowest and highest prices traded on the day shown. A wide range means a bumpy day." },
  range52: { title: '52-week range', body: 'The lowest and highest prices over the past year. It shows where today sits within a year of ups and downs.' },
  tracks: { title: 'Tracks', body: 'The index the fund copies. An index is a list of companies; the fund holds them so you get them all in one share.' },
  expenseRatio: { title: 'Yearly fee (expense ratio)', body: "What the fund charges each year, as a share of your money. 0.50% means $5 a year for every $1,000 invested." },
  chart: { title: 'Reading the bars', body: 'Each bar is one trading day, from open to close. Mint: it closed higher than it opened. Peach: it closed lower.' },
};
