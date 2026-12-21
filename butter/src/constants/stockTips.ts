// v1.9.2: the "what is this?" tips on the stock page. Plain words, no advice.
export type TipKey = 'price' | 'change' | 'open' | 'prevClose' | 'dayRange' | 'range52' | 'tracks' | 'expenseRatio' | 'chart';

export const STOCK_TIPS: Record<TipKey, { title: string; body: string }> = {
  price: { title: 'Price', body: 'The latest price one share traded at, in US dollars. It can be up to 20 minutes old.' },
  change: { title: 'Change today', body: "How far the price has moved since yesterday's close, in dollars and as a percentage." },
  open: { title: 'Open', body: 'The price of the first trade when the market opened today.' },
  prevClose: { title: 'Previous close', body: 'The price of the last trade when the market closed on the previous trading day.' },
  dayRange: { title: 'Day range', body: "The lowest and highest prices traded so far today. A wide range means a bumpy day." },
  range52: { title: '52-week range', body: 'The lowest and highest prices over the past year. It shows where today sits within a year of ups and downs.' },
  tracks: { title: 'Tracks', body: 'The index the fund copies. An index is a list of companies; the fund holds them so you get them all in one share.' },
  expenseRatio: { title: 'Yearly fee (expense ratio)', body: "What the fund charges each year, as a share of your money. 0.50% means $5 a year for every $1,000 invested." },
  chart: { title: 'Reading the bars', body: 'Each bar is one trading day, from open to close. Mint: it closed higher than it opened. Peach: it closed lower.' },
};
