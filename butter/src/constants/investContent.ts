// v1.9.0 Invest — tour cards and lesson decks, as data. Adding a deck is a
// content change: put it here (with sources) and the Learn shelf shows it.
//
// Copy rules (design doc → Tutorials): plain words, no advice, no named real
// stock or broker picks. Every lesson deck lists the sources its facts rest on.
// The copy guard in src/lib/investContent.test.ts enforces the worst words.

import { LESSON_REWARD, WEEKLY_PROFIT_CAP } from '../lib/investMath';

export type Card = { emoji: string; title: string; body: string };
export type TourStage = { stage: number; cards: Card[] };
export type LessonDeck = {
  id: string;
  stage: number;
  emoji: string;
  title: string;
  cards: Card[];
  sources: string[];
};

const DESIGN_DOC =
  'https://github.com/aneo008/Butterbear-Expense-Tracker/blob/main/docs/superpowers/specs/2026-12-20-v1.9-invest-design.md';
// Sources checked word for word against the live pages on 2026-12-20 (fact-check
// doc: https://claude.ai/artifact/LG4tNbEGj8H958japuPCpg). Each card stays inside
// what its page says. Re-check them when a deck's wording changes.
const MONEYSENSE_WHAT_IS_INVESTING = 'https://www.moneysense.gov.sg/investments/what-is-investing/';
const INVESTOR_GOV_INTRO = 'https://www.investor.gov/introduction-investing';
const INVESTOR_GOV_RAINY_DAY = 'https://www.investor.gov/introduction-investing/investing-basics/save-and-invest/save-rainy-day';
const INVESTOR_GOV_RISK_TOLERANCE = 'https://www.investor.gov/introduction-investing/investing-basics/save-and-invest/gauge-your-risk-tolerance';

export const INVEST_TOUR: TourStage[] = [
  {
    stage: 1,
    cards: [
      {
        emoji: '🐰',
        title: 'Meet the bunnies',
        body: "Say hi to the Strawberry bunny 🍓 and the Osaka bunny! SBD (Strawberry Dollars) stands in for the Singapore dollar, and OSD (Osaka Dollars) stands in for the US dollar. Both are pretend money that works like the real thing — and 1 Butter coin = 100 SBD.",
      },
      {
        emoji: '👛',
        title: 'Your wallet',
        body: 'Your wallet holds SBD. Turn coins into SBD here. Soon you\'ll use it to practise buying real stocks at real prices — with nothing real at stake.',
      },
      {
        emoji: '🔁',
        title: 'Coins in, coins back',
        body: `You can always take back what you put in. Only profit on top is limited, to ${WEEKLY_PROFIT_CAP} coins a week. Put in 3,000 and grow it to 3,500? The 3,000 comes back right away, and the extra 500 at ${WEEKLY_PROFIT_CAP} a week.`,
      },
      {
        emoji: '📚',
        title: 'Learn as you go',
        body: `Lessons live on the Learn shelf — finish one for +${LESSON_REWARD} coins the first time. Tap ? up top to see this tour again, or tap a bunny any time to check what it stands for.`,
      },
    ],
  },
  {
    stage: 2,
    cards: [
      {
        emoji: '👀',
        title: 'Your watchlist',
        body: 'Invest now has a watchlist: 14 real US stocks and funds with their latest prices. Tap one to open its page.',
      },
      {
        emoji: '📄',
        title: 'Reading a stock page',
        body: 'Each page shows the price, how much it moved from the previous close, and a few key numbers. Tap any ⓘ to learn what a number means.',
      },
      {
        emoji: '🕰️',
        title: 'Prices as of…',
        body: "Prices come from a sheet that updates through the day and may be delayed. Check the 'Prices as of' line, and tap ↻ to refresh.",
      },
    ],
  },
];

export const LESSON_DECKS: LessonDeck[] = [
  {
    id: 'money-in-invest',
    stage: 1,
    emoji: '💱',
    title: 'Money in Invest',
    cards: [
      { emoji: '🍓', title: 'Strawberry Dollars (SBD)', body: 'SBD stands in for the Singapore dollar. It\'s the money in your Invest wallet.' },
      { emoji: '🐰', title: 'Osaka Dollars (OSD)', body: 'OSD stands in for the US dollar. US stocks are priced in it. It arrives with brokers in a coming update.' },
      { emoji: '🪙', title: 'Coins become SBD', body: '1 Butter coin = 100 SBD. You convert whole coins, and you can always take back what you put in.' },
      { emoji: '⏳', title: 'Profit comes back slowly', body: `Anything you earn on top of what you put in comes back at up to ${WEEKLY_PROFIT_CAP} coins a week, so the Shop stays fair for everyone.` },
    ],
    sources: [DESIGN_DOC],
  },
  {
    id: 'investing-vs-saving',
    stage: 1,
    emoji: '🐷',
    title: 'Investing vs saving',
    cards: [
      // Investor.gov, Save for a Rainy Day
      { emoji: '🏦', title: 'Saving', body: 'Savings are kept somewhere safe that you can get to at any time. Many people save enough to cover an emergency, like losing a job.' },
      // MoneySense, What is investing?
      { emoji: '🌱', title: 'Investing', body: 'Investing means putting money into things like shares, bonds or funds that can grow over time. You take on some risk for the chance of higher returns.' },
      // MoneySense, What is investing?
      { emoji: '⚖️', title: 'More growth, more risk', body: 'Investments generally earn more than a bank deposit. But every investment has risk — you can lose some or even all of what you put in.' },
      // Investor.gov, Introduction to Investing
      { emoji: '🧺', title: 'Both have a job', body: 'A savings account suits short-term goals and an emergency fund. Investing suits goals that are many years away.' },
    ],
    sources: [INVESTOR_GOV_RAINY_DAY, MONEYSENSE_WHAT_IS_INVESTING, INVESTOR_GOV_INTRO],
  },
  {
    id: 'before-you-invest',
    stage: 1,
    emoji: '🧰',
    title: 'Before you invest',
    cards: [
      // MoneySense, What is investing? (all three cards)
      { emoji: '🧾', title: 'Cover the basics first', body: 'Many people make sure they have money for daily costs, an emergency fund and basic insurance before they invest.' },
      { emoji: '🛟', title: 'How big an emergency fund?', body: 'Many guides suggest an emergency fund of 3 to 6 months of expenses — your monthly spending times 3, up to times 6.' },
      { emoji: '💳', title: 'High-interest debt', body: 'Credit card balances and personal loans can charge 20% interest or more — and no investment reliably earns that much.' },
    ],
    sources: [MONEYSENSE_WHAT_IS_INVESTING],
  },
  {
    id: 'leave-it-alone',
    stage: 1,
    emoji: '🌳',
    title: 'Only invest what you can leave alone',
    cards: [
      // MoneySense, What is investing?
      { emoji: '🌳', title: 'Leave it to grow', body: 'Only invest money you can leave alone for as long as you plan to invest.' },
      // MoneySense, What is investing?
      { emoji: '🎢', title: 'Investments can fall', body: 'Investments can fall in value. In some cases, you could lose everything you put in.' },
      // Investor.gov, Gauge Your Risk Tolerance
      { emoji: '⏰', title: 'Needing it soon is the trap', body: "If you need the money within about five years, risky investments may not suit you. When it's time to sell, prices could be down and you may take a loss." },
      // Investor.gov, Introduction to Investing + MoneySense, What is investing?
      { emoji: '🛟', title: 'Emergencies first', body: "A savings account is a good place for an emergency fund — money for unexpected costs. Keeping it separate lets your investments grow undisturbed, so you're less likely to sell at a loss when markets are down." },
      { emoji: '🧸', title: 'Practise here first', body: "In Butter it's all pretend, so it's a safe place to feel the ups and downs before ever using real money." },
    ],
    sources: [MONEYSENSE_WHAT_IS_INVESTING, INVESTOR_GOV_RISK_TOLERANCE, INVESTOR_GOV_INTRO],
  },
  // v1.9.3 decks. Facts quote MoneySense "What is investing?" (fetched 2026-12-21):
  //  "Shares Securities issued by companies to raise capital from investors."
  //  "When you buy shares, you become a part-owner (shareholder) of that company."
  //  "Your ownership proportion equals the number of shares you hold relative to the total shares in issue."
  //  "Higher volatility means larger and more frequent price swings in both directions."
  //  "Capital gain or loss The profit or loss you make when you sell an investment"
  //  "Exchange-Traded Fund (ETF) A type of investment fund that pools money from investors and is listed and
  //   traded on a stock exchange … in the same way as a share."
  //  "Many ETFs hold a diversified basket of investments, allowing investors to gain exposure to a market,
  //   sector, theme or asset class through a single purchase."
  //  "Some track an index … rather than trying to outperform it."
  //  "Index A measure that tracks the performance of a specific group of investments — for example … the
  //   S&P 500, which tracks 500 major US companies."
  //  "Diversification Spreading your money across different investments so that a single bad outcome does
  //   not wipe out your whole portfolio — think of it as not putting all your eggs in one basket."
  //  "Dividend A payment made by a company to its shareholders, usually out of profits."
  //  "Dividends are not guaranteed — a company may reduce or stop paying them if profits fall, or choose to
  //   reinvest earnings instead."
  //  "Investment income Money earned from your investment while you still hold it, such as dividends"
  {
    id: 'what-is-a-stock',
    stage: 2,
    emoji: '🧩',
    title: 'What is a stock?',
    cards: [
      { emoji: '🏢', title: 'Shares', body: 'Companies issue shares to raise money from investors. A stock is a share in a company.' },
      { emoji: '🤝', title: 'You own a slice', body: 'Buy shares and you become a part-owner, called a shareholder. For one share class, your ownership is your shares divided by all shares outstanding.' },
      { emoji: '🎢', title: 'Prices move', body: 'Share prices go up and down. More volatile shares tend to have bigger price swings in either direction.' },
      { emoji: '🧮', title: 'Gain or loss', body: 'When you sell, subtract what you paid from what you receive. A positive result is a gain. A negative result is a loss. This example ignores fees and taxes.' },
    ],
    sources: [
      // Research readback C1–C4 (2026-12-22)
      MONEYSENSE_WHAT_IS_INVESTING,
      'https://www.investor.gov/introduction-investing/investing-basics/investment-products/stocks',
      'https://www.sec.gov/Archives/edgar/data/1326428/000132642812000006/R5.htm',
      'https://www2.asx.com.au/content/dam/asx/investors/investment-tools-and-resources/online-courses/shares/shares-course-3.pdf',
      'https://www.irs.gov/taxtopics/tc409',
      'https://dfpi.ca.gov/wp-content/uploads/2025/09/GuidetoUnderstandingInvesting-DFPI_2025.pdf',
    ],
  },
  {
    id: 'what-is-an-etf',
    stage: 2,
    emoji: '🧺',
    title: 'What is an ETF?',
    cards: [
      { emoji: '🏦', title: 'A fund you can trade', body: 'An ETF (exchange-traded fund) pools money from many investors and is bought and sold on a stock exchange, just like a share.' },
      { emoji: '🧺', title: 'A basket in one buy', body: 'Many ETFs hold a basket of investments. One purchase can give you a small stake in many companies across a market, sector or theme.' },
      { emoji: '📏', title: 'Following an index', body: 'Some ETFs copy an index instead of trying to beat it. An index tracks a group of investments: the S&P 500 tracks 500 major US companies.' },
      { emoji: '🥚', title: 'Not all eggs in one basket', body: 'Spreading your money across different investments reduces the impact if one does badly. This is called diversification. You can still lose money.' },
    ],
    sources: [
      // Research readback C5–C8 (2026-12-22)
      MONEYSENSE_WHAT_IS_INVESTING,
      'https://www.investor.gov/introduction-investing/investing-basics/investment-products/mutual-funds-and-exchange-traded-2',
      'https://www.investor.gov/introduction-investing/getting-started/asset-allocation?view=full',
      'https://www.investor.gov/introduction-investing/investing-basics/investment-products/mutual-funds-and-exchange-traded-4',
      'https://www.investor.gov/introduction-investing/investing-basics/save-and-invest/diversify-your-investments',
    ],
  },
  {
    id: 'reading-a-stock-page',
    stage: 2,
    emoji: '🔎',
    title: 'Reading a stock page',
    cards: [
      { emoji: '💵', title: 'Price and change', body: "The big number is the latest price. Under it: how far it moved from the previous close. That reference can include a dividend adjustment." },
      { emoji: '📊', title: 'The daily bars', body: 'Each bar is one trading day, from open to close. Mint: it closed higher than it opened. Peach: lower.' },
      { emoji: '↕️', title: 'Ranges', body: "Day range is today's low to high. The 52-week range shows the past year's low and high, so you can see where today sits." },
      { emoji: '🧾', title: 'Fund facts', body: 'Funds show their investment goals and yearly costs. Index funds also show what they track. Lower fees leave more of your money invested.' },
    ],
    sources: [
      // Research readback C9 (2026-12-22)
      DESIGN_DOC,
      'https://www.investor.gov/introduction-investing/investing-basics/glossary/expense-ratio',
      'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/updated',
    ],
  },
  {
    id: 'dividends',
    stage: 2,
    emoji: '🍯',
    title: 'Dividends',
    cards: [
      { emoji: '🍯', title: 'What a dividend is', body: 'A dividend is a payment a company makes to its shareholders, usually out of its profits.' },
      { emoji: '🌱', title: 'Income while you hold', body: 'Dividends are income you earn while you still own the shares, without selling them.' },
      { emoji: '⚠️', title: 'They can stop', body: 'Dividends can change. A company may cut or stop them if profits fall, or keep the money to reinvest instead.' },
      { emoji: '🧸', title: 'In Butter', body: "Butter shows price changes only. It doesn’t add dividends or fund distributions to your pretend wallet." },
    ],
    sources: [
      // Research readback C10–C12 (2026-12-22)
      MONEYSENSE_WHAT_IS_INVESTING,
      'https://www.investor.gov/introduction-investing/investing-basics/glossary/dividend',
      'https://www2.asx.com.au/content/dam/asx/investors/investment-tools-and-resources/online-courses/shares/shares-course-3.pdf',
      'https://www.finra.org/investors/investing/investment-products/stocks',
    ],
  },
];

/** Just-in-time triggers → the deck shown once at that moment. */
export const JIT: Record<'first_coins_in', string> = {
  first_coins_in: 'leave-it-alone',
};

/** Stage numbers whose tour cards haven't been seen, in order — mark exactly these once shown. */
export function unseenTourStages(tourSeen: number[]): number[] {
  return INVEST_TOUR.map(t => t.stage).filter(n => !tourSeen.includes(n)).sort((a, b) => a - b);
}

/** Tour cards from every stage not yet seen, in stage order. */
export function unseenTourCards(tourSeen: number[]): Card[] {
  return [...INVEST_TOUR]
    .sort((a, b) => a.stage - b.stage)
    .filter(t => !tourSeen.includes(t.stage))
    .flatMap(t => t.cards);
}

/** Every tour card, for the ? replay. */
export function allTourCards(): Card[] {
  return unseenTourCards([]);
}
