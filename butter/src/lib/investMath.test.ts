import { describe, it, expect } from 'vitest';
import {
  SBD_CENTS_PER_COIN, WEEKLY_PROFIT_CAP, emptyInvestState, parseInvestState, weekStartISO,
  sbdValueCoins, returnAllowance, convertCoinsIn, returnCoinsOut, InvestState, ConvertResult,
} from './investMath';

const state = (fields: Partial<InvestState>): InvestState => ({ ...emptyInvestState(), ...fields });
const coinsWorth = (coins: number) => coins * SBD_CENTS_PER_COIN;
function okState(r: ConvertResult): InvestState {
  if (!r.ok) throw new Error(`expected ok, got ${r.reason}`);
  return r.state;
}

describe('parseInvestState', () => {
  it('parses empty, missing and broken input to an empty wallet', () => {
    for (const raw of [undefined, null, '', '{oops', '[]', '5']) {
      expect(parseInvestState(raw)).toEqual(emptyInvestState());
    }
  });
  it('keeps known fields and defaults the rest', () => {
    const s = parseInvestState('{"sbd_cents":500}');
    expect(s).toEqual({ ...emptyInvestState(), sbd_cents: 500 });
  });
  it('falls back to the default for a field of the wrong type', () => {
    expect(parseInvestState('{"sbd_cents":"x","decks_done":[1,"a"]}')).toEqual(emptyInvestState());
  });
});

describe('weekStartISO', () => {
  it('week starts on Monday', () => {
    expect(weekStartISO('2026-12-20')).toBe('2026-12-14'); // Sunday
    expect(weekStartISO('2026-12-21')).toBe('2026-12-21'); // Monday
    expect(weekStartISO('2026-12-23')).toBe('2026-12-21'); // Wednesday
  });
});

describe('coins in', () => {
  it('converts coins in', () => {
    const s = okState(convertCoinsIn(emptyInvestState(), 250, 300));
    expect(s.sbd_cents).toBe(2_500_000);
    expect(s.net_coins_invested).toBe(250);
  });
  it('rejects bad amounts in', () => {
    for (const n of [0, -5, 1.5, NaN, Infinity]) {
      expect(convertCoinsIn(emptyInvestState(), n, 300)).toEqual({ ok: false, reason: 'bad_amount' });
    }
    expect(convertCoinsIn(emptyInvestState(), 301, 300)).toEqual({ ok: false, reason: 'not_enough_coins' });
  });
});

describe('coins out', () => {
  it('returns principal without using the cap', () => {
    const s = state({ sbd_cents: coinsWorth(3000), net_coins_invested: 3000 });
    expect(returnAllowance(s, '2026-12-21')).toEqual({ freeCoins: 3000, profitLeft: WEEKLY_PROFIT_CAP, maxCoins: 3000 });
    const next = okState(returnCoinsOut(s, 3000, '2026-12-21'));
    expect(next.sbd_cents).toBe(0);
    expect(next.net_coins_invested).toBe(0);
    expect(next.profit_returned_week).toBe(0);
  });

  it('caps profit at 200 a week', () => {
    const s = state({ sbd_cents: coinsWorth(3500), net_coins_invested: 3000 });
    expect(returnAllowance(s, '2026-12-21').maxCoins).toBe(3200);
    const next = okState(returnCoinsOut(s, 3200, '2026-12-21'));
    expect(next.net_coins_invested).toBe(0);
    expect(next.profit_returned_week).toBe(200);
    expect(next.cap_week).toBe('2026-12-21');
    expect(returnCoinsOut(next, 1, '2026-12-27')).toEqual({ ok: false, reason: 'over_allowance' });
    expect(returnAllowance(next, '2026-12-28')).toEqual({ freeCoins: 0, profitLeft: 200, maxCoins: 200 });
  });

  it('keeps principal as coins in minus coins out after returning at a loss', () => {
    // Put in 1000, value drops to 500, take back 200: 800 of what you put in is still yours.
    const s = state({ sbd_cents: coinsWorth(500), net_coins_invested: 1000 });
    expect(returnAllowance(s, '2026-12-21').maxCoins).toBe(500);
    const next = okState(returnCoinsOut(s, 200, '2026-12-21'));
    expect(sbdValueCoins(next)).toBe(300);
    expect(next.net_coins_invested).toBe(800);
    expect(next.profit_returned_week).toBe(0);
  });

  it('lets you take back all you put in once a loss recovers', () => {
    // ...then the price recovers so the 300 left is worth 1000 again.
    const recovered = state({ sbd_cents: coinsWorth(1000), net_coins_invested: 800 });
    expect(returnAllowance(recovered, '2026-12-21')).toEqual({ freeCoins: 800, profitLeft: 200, maxCoins: 1000 });
    const next = okState(returnCoinsOut(recovered, 1000, '2026-12-21'));
    // Lifetime: in 1000, out 200 + 1000 = 1200 → exactly 200 of profit, counted against the cap.
    expect(next.profit_returned_week).toBe(200);
    expect(next.net_coins_invested).toBe(0);
  });

  it('rejects bad amounts out', () => {
    const s = state({ sbd_cents: coinsWorth(100), net_coins_invested: 100 });
    for (const n of [0, -1, 2.5, NaN]) {
      expect(returnCoinsOut(s, n, '2026-12-21')).toEqual({ ok: false, reason: 'bad_amount' });
    }
    expect(returnCoinsOut(s, 101, '2026-12-21')).toEqual({ ok: false, reason: 'over_allowance' });
  });

  it('returns new objects and leaves the input unchanged', () => {
    const s = state({ sbd_cents: coinsWorth(100), net_coins_invested: 100 });
    const before = JSON.stringify(s);
    const next = okState(returnCoinsOut(s, 50, '2026-12-21'));
    expect(next).not.toBe(s);
    expect(JSON.stringify(s)).toBe(before);
    okState(convertCoinsIn(s, 10, 10));
    expect(JSON.stringify(s)).toBe(before);
  });
});
