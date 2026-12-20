import { describe, it, expect } from 'vitest';
import { INVEST_TOUR, LESSON_DECKS, JIT, unseenTourCards } from '../constants/investContent';

describe('invest tour', () => {
  it('shows every stage-1 card to someone who has seen nothing, starting with the bunnies', () => {
    const cards = unseenTourCards([]);
    expect(cards.length).toBe(INVEST_TOUR.find(t => t.stage === 1)!.cards.length);
    expect(cards[0].title).toBe('Meet the bunnies');
  });
  it('shows nothing once stage 1 is seen', () => {
    expect(unseenTourCards([1])).toEqual([]);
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
  it('include the three v1.9.0 decks', () => {
    expect(LESSON_DECKS.map(d => d.id)).toEqual(
      expect.arrayContaining(['money-in-invest', 'investing-vs-saving', 'leave-it-alone'])
    );
  });
  it('just-in-time triggers name existing decks', () => {
    for (const id of Object.values(JIT)) {
      expect(LESSON_DECKS.some(d => d.id === id)).toBe(true);
    }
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
