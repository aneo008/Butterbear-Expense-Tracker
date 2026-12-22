import { describe, it, expect } from 'vitest';
import { INVEST_TOUR, LESSON_DECKS, JIT, unseenTourCards, unseenTourStages } from '../constants/investContent';

describe('invest tour', () => {
  it('shows every card to someone who has seen nothing, starting with the bunnies', () => {
    const cards = unseenTourCards([]);
    expect(cards.length).toBe(INVEST_TOUR.reduce((n, t) => n + t.cards.length, 0));
    expect(cards[0].title).toBe('Meet the bunnies');
  });
  it('shows only the stage-2 cards to someone who saw stage 1', () => {
    expect(unseenTourCards([1])).toEqual(INVEST_TOUR.find(t => t.stage === 2)!.cards);
    expect(unseenTourCards([1])[0].title).toBe('Your watchlist');
    expect(unseenTourCards([1, 2])).toEqual([]);
  });
});

describe('unseenTourStages, stage 2', () => {
  it('lists stage 2 for someone who saw stage 1', () => {
    expect(unseenTourStages([1])).toEqual([2]);
  });
});

describe('unseenTourStages', () => {
  it('lists every stage not yet seen, so each shown stage gets marked', () => {
    expect(unseenTourStages([])).toEqual(INVEST_TOUR.map(t => t.stage).sort((a, b) => a - b));
    expect(unseenTourStages([1])).toEqual(INVEST_TOUR.map(t => t.stage).filter(n => n !== 1).sort((a, b) => a - b));
  });
});

describe('lesson decks', () => {
  it('have unique ids, 3–5 cards and at least one https source', () => {
    const ids = LESSON_DECKS.map(d => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of LESSON_DECKS) {
      expect(d.cards.length).toBeGreaterThanOrEqual(3);
      expect(d.cards.length).toBeLessThanOrEqual(5);
      expect(d.sources.some(s => s.startsWith('https://'))).toBe(true);
    }
  });
  it('include the v1.9.0 decks', () => {
    expect(LESSON_DECKS.map(d => d.id)).toEqual(
      expect.arrayContaining(['money-in-invest', 'investing-vs-saving', 'before-you-invest', 'leave-it-alone',
        'what-is-a-stock', 'what-is-an-etf', 'reading-a-stock-page', 'dividends'])
    );
  });
  it('just-in-time triggers name existing decks', () => {
    for (const id of Object.values(JIT)) {
      expect(LESSON_DECKS.some(d => d.id === id)).toBe(true);
    }
  });
});

describe('before you invest', () => {
  it('covers daily costs and insurance, a 3–6 month emergency fund and high-interest debt', () => {
    const deck = LESSON_DECKS.find(d => d.id === 'before-you-invest')!;
    const text = deck.cards.map(c => c.body).join(' ');
    expect(text).toMatch(/insurance/);
    expect(text).toMatch(/3 to 6 months/);
    expect(text).toMatch(/credit card/i);
  });
  it('leave-it-alone opens with the leave-it-untouched rule', () => {
    const deck = LESSON_DECKS.find(d => d.id === 'leave-it-alone')!;
    expect(deck.cards[0].body).toMatch(/leave alone for as long as you plan to invest/);
  });
});

describe('copy guard', () => {
  it('never reads as advice', () => {
    const banned = /you should buy|guaranteed|recommend/i;
    const all = [...INVEST_TOUR.flatMap(t => t.cards), ...LESSON_DECKS.flatMap(d => d.cards)];
    for (const c of all) {
      expect(banned.test(c.title + ' ' + c.body), c.title).toBe(false);
    }
  });
});

it('backs each stage 2 deck with additional sources and explains residual risk', () => {
  for (const deck of LESSON_DECKS.filter(d => d.stage === 2)) {
    expect(new Set(deck.sources).size, deck.id).toBeGreaterThan(1);
  }
  const text = (id: string) => LESSON_DECKS.find(d => d.id === id)!.cards.map(c => c.body).join(' ');
  expect(text('what-is-a-stock')).toMatch(/shares outstanding/);
  expect(text('what-is-an-etf')).toMatch(/still lose money/);
});
