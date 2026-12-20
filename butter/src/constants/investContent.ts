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

const DESIGN_DOC =
  'https://github.com/aneo008/Butterbear-Expense-Tracker/blob/main/docs/superpowers/specs/2026-12-20-v1.9-invest-design.md';
const MONEYSENSE_WHAT_IS_INVESTING = 'https://www.moneysense.gov.sg/investments/what-is-investing/';
const INVESTOR_GOV_SAVE_AND_INVEST = 'https://www.investor.gov/introduction-investing/investing-basics/save-and-invest';
const INVESTOR_GOV_EMERGENCY_FUND = 'https://www.investor.gov/introduction-investing/investing-basics/glossary/emergency-fund';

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
        body: 'You can always take back what you put in. Only profit on top is limited, to 200 coins a week. Put in 3,000 and grow it to 3,500? The 3,000 comes back right away, and the extra 500 at 200 a week.',
      },
      {
        emoji: '📚',
        title: 'Learn as you go',
        body: 'Lessons live on the Learn shelf — finish one for +10 coins the first time. Tap ? up top to see this tour again, or tap a bunny any time to check what it stands for.',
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
      { emoji: '⏳', title: 'Profit comes back slowly', body: 'Anything you earn on top of what you put in comes back at up to 200 coins a week, so the Shop stays fair for everyone.' },
    ],
    sources: [DESIGN_DOC],
  },
  {
    id: 'investing-vs-saving',
    stage: 1,
    emoji: '🐷',
    title: 'Investing vs saving',
    cards: [
      { emoji: '🏦', title: 'Saving', body: 'Saving keeps money safe and ready for things you\'ll need soon — and for surprises, like a broken phone.' },
      { emoji: '🌱', title: 'Investing', body: 'Investing puts money into things like shares of companies, to try to grow it over many years.' },
      { emoji: '⚖️', title: 'More growth, more risk', body: 'Investing usually aims to grow more than a bank savings account. But every investment has risk — you can lose some or even all of what you put in.' },
      { emoji: '🧺', title: 'Both have a job', body: 'Many people keep savings for short-term needs and emergencies, and invest money meant for goals that are years away.' },
    ],
    sources: [MONEYSENSE_WHAT_IS_INVESTING, INVESTOR_GOV_SAVE_AND_INVEST],
  },
  {
    id: 'leave-it-alone',
    stage: 1,
    emoji: '🌳',
    title: 'Only invest what you can leave alone',
    cards: [
      { emoji: '🎢', title: 'Prices go up and down', body: 'Investments can drop in value — sometimes a lot, and sometimes for a long time.' },
      { emoji: '⏰', title: 'Needing it soon is the trap', body: 'If you might need the money soon, you could be forced to sell while prices are down.' },
      { emoji: '🛟', title: 'Emergencies first', body: 'An emergency fund is money kept aside, often in a savings account, for unexpected costs. It means you won\'t have to sell investments in a hurry.' },
      { emoji: '🧸', title: 'Practise here first', body: 'In Butter it\'s all pretend, so it\'s a safe place to feel the ups and downs before ever using real money.' },
    ],
    sources: [INVESTOR_GOV_SAVE_AND_INVEST, INVESTOR_GOV_EMERGENCY_FUND, MONEYSENSE_WHAT_IS_INVESTING],
  },
];

/** Just-in-time triggers → the deck shown once at that moment. */
export const JIT: Record<'first_coins_in', string> = {
  first_coins_in: 'leave-it-alone',
};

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
