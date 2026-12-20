// v1.9.0 Invest — pure wallet maths. No storage, no React: both data layers
// (queries.web.ts and queries.ts) persist what these functions return, so the
// rules live in exactly one place.
//
// Rules (design: docs/superpowers/specs/2026-12-20-v1.9-invest-design.md):
// - 1 Butter coin = 100 SBD. SBD is held as integer cents (1 coin = 10 000 cents).
// - Coins → SBD is uncapped.
// - SBD → coins is never capped up to `net_coins_invested` (what you put in);
//   only profit above that counts against a weekly cap (Mon–Sun, local time).
// - `net_coins_invested` is exactly coins in − coins out (never below 0). Only the
//   part of a return above it is profit, so lifetime profit is what's capped; a
//   loss that later recovers comes back as principal, not as capped profit.
import { isoToDate, dateToISO, addDaysISO } from './date';

export const SBD_CENTS_PER_COIN = 10_000;
export const WEEKLY_PROFIT_CAP = 200;
export const LESSON_REWARD = 10;

export type InvestState = {
  sbd_cents: number;
  net_coins_invested: number;
  cap_week: string | null;        // ISO date of the Monday the counter belongs to
  profit_returned_week: number;   // profit coins returned during cap_week
  tour_seen: number[];            // stage numbers whose tour cards were seen
  decks_done: string[];           // lesson deck ids finished (rewarded) at least once
  jit_seen: string[];             // just-in-time triggers already shown
};

export function emptyInvestState(): InvestState {
  return {
    sbd_cents: 0,
    net_coins_invested: 0,
    cap_week: null,
    profit_returned_week: 0,
    tour_seen: [],
    decks_done: [],
    jit_seen: [],
  };
}

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isNumArray = (v: unknown): v is number[] => Array.isArray(v) && v.every(x => typeof x === 'number');
const isStrArray = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string');

/** Read the stored JSON; anything missing, broken or of the wrong type falls back to its default. */
export function parseInvestState(raw: string | null | undefined): InvestState {
  const base = emptyInvestState();
  if (!raw) return base;
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return base; }
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return base;
  const o = v as Record<string, unknown>;
  return {
    sbd_cents: isCount(o.sbd_cents) ? o.sbd_cents : base.sbd_cents,
    net_coins_invested: isCount(o.net_coins_invested) ? o.net_coins_invested : base.net_coins_invested,
    cap_week: typeof o.cap_week === 'string' ? o.cap_week : base.cap_week,
    profit_returned_week: isCount(o.profit_returned_week) ? o.profit_returned_week : base.profit_returned_week,
    tour_seen: isNumArray(o.tour_seen) ? [...o.tour_seen] : base.tour_seen,
    decks_done: isStrArray(o.decks_done) ? [...o.decks_done] : base.decks_done,
    jit_seen: isStrArray(o.jit_seen) ? [...o.jit_seen] : base.jit_seen,
  };
}

/** The Monday (local time) of the week containing `iso`. */
export function weekStartISO(iso: string): string {
  const day = isoToDate(iso).getDay(); // 0 = Sunday
  const back = (day + 6) % 7;
  return addDaysISO(dateToISO(isoToDate(iso)), -back);
}

/** Whole coins the SBD balance is worth. */
export function sbdValueCoins(s: InvestState): number {
  return Math.floor(s.sbd_cents / SBD_CENTS_PER_COIN);
}

export type ReturnAllowance = { freeCoins: number; profitLeft: number; maxCoins: number };

export function returnAllowance(s: InvestState, today: string): ReturnAllowance {
  const value = sbdValueCoins(s);
  const freeCoins = Math.min(s.net_coins_invested, value);
  const used = s.cap_week === weekStartISO(today) ? s.profit_returned_week : 0;
  const profitLeft = Math.max(0, WEEKLY_PROFIT_CAP - used);
  return { freeCoins, profitLeft, maxCoins: Math.min(value, freeCoins + profitLeft) };
}

export type ConvertResult =
  | { ok: true; state: InvestState }
  | { ok: false; reason: 'bad_amount' | 'not_enough_coins' | 'over_allowance' };

const isWholePositive = (n: number) => Number.isInteger(n) && n > 0;

export function convertCoinsIn(s: InvestState, coins: number, coinBalance: number): ConvertResult {
  if (!isWholePositive(coins)) return { ok: false, reason: 'bad_amount' };
  if (coins > coinBalance) return { ok: false, reason: 'not_enough_coins' };
  return {
    ok: true,
    state: {
      ...parseInvestState(JSON.stringify(s)),
      sbd_cents: s.sbd_cents + coins * SBD_CENTS_PER_COIN,
      net_coins_invested: s.net_coins_invested + coins,
    },
  };
}

export function returnCoinsOut(s: InvestState, coins: number, today: string): ConvertResult {
  if (!isWholePositive(coins)) return { ok: false, reason: 'bad_amount' };
  if (coins > returnAllowance(s, today).maxCoins) return { ok: false, reason: 'over_allowance' };
  const week = weekStartISO(today);
  const usedThisWeek = s.cap_week === week ? s.profit_returned_week : 0;
  const principalPart = Math.min(coins, s.net_coins_invested);
  const profitPart = coins - principalPart;
  const sbd_cents = s.sbd_cents - coins * SBD_CENTS_PER_COIN;
  return {
    ok: true,
    state: {
      ...parseInvestState(JSON.stringify(s)),
      sbd_cents,
      net_coins_invested: s.net_coins_invested - principalPart,
      cap_week: week,
      profit_returned_week: usedThisWeek + profitPart,
    },
  };
}
