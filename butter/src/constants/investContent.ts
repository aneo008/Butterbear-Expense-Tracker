// v1.9.0 Invest — tour cards and lesson decks, as data. Adding a deck is a
// content change: put it here (with sources) and the Learn shelf shows it.
//
// Copy rules (design doc → Tutorials): plain words, no advice, no named real
// stock or broker picks. Every lesson deck lists the sources its facts rest on.
// The copy guard in src/lib/investContent.test.ts enforces the worst words.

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

import { LESSON_REWARD, WEEKLY_PROFIT_CAP } from '../lib/investMath';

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
      { emoji: '🧾', title: 'Cover the basics first', body: 'Before investing, make sure you have money for daily costs, an emergency fund and basic insurance.' },
      { emoji: '🛟', title: 'How big an emergency fund?', body: 'A common guide: 3 to 6 months of your expenses. Multiply your monthly spending by 3 and by 6, and build up that much before investing.' },
      { emoji: '💳', title: 'High-interest debt first', body: 'Clear high-interest debt, like credit card balances and personal loans, first. No investment reliably beats a 20%+ interest rate.' },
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
