// v1.9.4: every rule about trips. Pure — both data layers call these, so what
// counts in a month, a year or a trip is decided in exactly one place.
//
//  - A MONTH leaves trips out (screens show a "not counted here" line instead).
//  - A YEAR counts the whole trip in the year it STARTED, whatever the dates
//    on its expenses, so every expense lands in exactly one year.
//  - An expense linked to a trip that no longer exists is an ordinary expense.
import { CategoryBreakdownRow, Expense, Trip } from '../db/types';
import { round2 } from './calc';
import { isoToDate } from './date';

export const HOME_CURRENCY = 'SGD';

const sum = (expenses: Expense[]): number => round2(expenses.reduce((s, e) => s + e.amount, 0));
const newestStartFirst = (a: Trip, b: Trip) => b.start_date.localeCompare(a.start_date);

// ---- money ----

/** `rate` is foreign units per 1 SGD. */
export function toSgd(foreign: number, rate: number): number {
  return round2(foreign / rate);
}

/** An already-saved foreign amount at a new rate. Never falls to zero: it was real money. */
export function recalcSgd(original: number, rate: number): number {
  return Math.max(0.01, toSgd(original, rate));
}

/** Read a typed rate either way round, returning foreign units per 1 SGD (null if unusable). */
export function parseRate(text: string, direction: 'perSgd' | 'perForeign'): number | null {
  let t = text.trim();
  if (/^[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replace(/,/g, ''); // 16,500.5
  else t = t.replace(/^(\d*),(\d+)$/, '$1.$2'); // 115,5 from a decimal-comma keyboard
  const n = Number(t);
  if (!Number.isFinite(n) || n <= 0) return null;
  const rate = direction === 'perSgd' ? n : 1 / n;
  return Number.isFinite(rate) && rate > 0 ? rate : null;
}

/** A stored rate as text for the form, never in 1e-7 notation. */
export function rateAsText(rate: number, direction: 'perSgd' | 'perForeign'): string {
  return (direction === 'perSgd' ? rate : 1 / rate)
    .toLocaleString('en-US', { maximumSignificantDigits: 6, useGrouping: false });
}

/** Currency a NEW entry starts in: bookings made ahead are usually paid in SGD. */
export function startingCurrency(trip: Trip, today: string): string {
  return trip.rate === null || today < trip.start_date ? HOME_CURRENCY : trip.currency;
}

export type EntryMoney = { amount: number; original_amount: number | null; original_currency: string | null };

/** What to store for a typed amount. Editing without touching the amount keeps the
 *  saved SGD value, so a later rate change never rewrites an entry by accident. */
export function resolveEntry(typed: number, entryCurrency: string, trip: Trip | null, editing: Expense | null): EntryMoney {
  if (entryCurrency === HOME_CURRENCY || !trip || trip.rate === null) {
    return { amount: typed, original_amount: null, original_currency: null };
  }
  const untouched =
    editing !== null && editing.trip_id === trip.id &&
    editing.original_currency === entryCurrency && editing.original_amount === typed;
  return {
    amount: untouched ? editing.amount : toSgd(typed, trip.rate),
    original_amount: typed,
    original_currency: entryCurrency,
  };
}

/** What the calculator should show when a saved entry's trip is changed. A foreign amount
 *  stays foreign only on a trip that can convert it; untouched amounts swap to the saved
 *  SGD and back, and digits the user changed are kept. */
export function moveEntry(
  editing: Expense, next: Trip | null, currency: string, value: number
): { currency: string; value: number } {
  if (currency !== HOME_CURRENCY) {
    if (next && next.currency === currency && next.rate !== null) return { currency, value };
    return { currency: HOME_CURRENCY, value: value === editing.original_amount ? editing.amount : value };
  }
  if (next && next.id === editing.trip_id && next.rate !== null &&
      editing.original_currency && editing.original_amount && value === editing.amount) {
    return { currency: editing.original_currency, value: editing.original_amount };
  }
  return { currency, value };
}

// ---- where an expense counts ----

export function tripOf(e: Expense, trips: Trip[]): Trip | null {
  return e.trip_id ? trips.find(t => t.id === e.trip_id) ?? null : null;
}

export function ordinaryExpenses(expenses: Expense[], trips: Trip[]): Expense[] {
  return expenses.filter(e => tripOf(e, trips) === null);
}

export function yearExpenses(expenses: Expense[], trips: Trip[], year: number): Expense[] {
  const y = String(year);
  return expenses.filter(e => (tripOf(e, trips)?.start_date ?? e.spent_at).slice(0, 4) === y);
}

/** Trips that started in `year`, newest first, with everything ever spent on each. */
export function tripsInYear(expenses: Expense[], trips: Trip[], year: number): { trip: Trip; total: number }[] {
  return trips
    .filter(t => t.start_date.slice(0, 4) === String(year))
    .sort(newestStartFirst)
    .map(trip => ({ trip, total: sum(expenses.filter(e => e.trip_id === trip.id)) }));
}

export function tripSpentForYear(expenses: Expense[], trips: Trip[], year: number): number {
  return round2(tripsInYear(expenses, trips, year).reduce((s, r) => s + r.total, 0));
}

/** Trips with spending DATED in this month — what the month left out. */
export function tripsInMonth(expenses: Expense[], trips: Trip[], month: string): { trip: Trip; total: number }[] {
  const dated = expenses.filter(e => e.spent_at.slice(0, 7) === month);
  return [...trips]
    .sort(newestStartFirst)
    .map(trip => ({ trip, rows: dated.filter(e => e.trip_id === trip.id) }))
    .filter(r => r.rows.length > 0)
    .map(r => ({ trip: r.trip, total: sum(r.rows) }));
}

export function breakdown(expenses: Expense[]): CategoryBreakdownRow[] {
  const totals = new Map<string, { total: number; count: number }>();
  for (const e of expenses) {
    const cur = totals.get(e.category_id) ?? { total: 0, count: 0 };
    cur.total += e.amount;
    cur.count += 1;
    totals.set(e.category_id, cur);
  }
  return Array.from(totals.entries())
    .map(([category_id, v]) => ({ category_id, total: v.total, count: v.count }))
    .sort((a, b) => b.total - a.total);
}

export type MonthSection = { month: string; total: number; tripTotal: number; data: Expense[] };

/** Group a newest-first list by month, keeping its order. `total` leaves trips out. */
export function monthSections(expenses: Expense[], trips: Trip[]): MonthSection[] {
  const byMonth = new Map<string, Expense[]>();
  for (const e of expenses) {
    const m = e.spent_at.slice(0, 7);
    const list = byMonth.get(m);
    if (list) list.push(e);
    else byMonth.set(m, [e]);
  }
  return Array.from(byMonth.entries()).map(([month, data]) => {
    const total = sum(ordinaryExpenses(data, trips));
    return { month, total, tripTotal: round2(sum(data) - total), data };
  });
}

// ---- one trip ----

export type TripStats = {
  total: number;
  foreignTotal: number; // what was typed in the trip's currency
  days: number;
  avgPerDay: number | null;
  breakdown: CategoryBreakdownRow[];
};

function daysInclusive(start: string, end: string): number {
  // Rounded: a day can be 23 or 25 hours where clocks change.
  return Math.max(0, Math.round((isoToDate(end).getTime() - isoToDate(start).getTime()) / 86_400_000) + 1);
}

/** The average is the WHOLE trip (flights paid months ahead and late charges too)
 *  over its full length, or over the days so far when it has no end date. */
export function tripStats(trip: Trip, expenses: Expense[], today: string): TripStats {
  const mine = expenses.filter(e => e.trip_id === trip.id);
  const total = sum(mine);
  const days = daysInclusive(trip.start_date, trip.end_date ?? today);
  return {
    total,
    foreignTotal: round2(
      mine.reduce((s, e) => s + (e.original_currency === trip.currency ? e.original_amount ?? 0 : 0), 0)
    ),
    days,
    avgPerDay: days > 0 ? total / days : null,
    breakdown: breakdown(mine),
  };
}

/** End date to store when the user finishes a trip. */
export function finishedEndDate(trip: Trip, today: string): string {
  if (trip.end_date !== null && trip.end_date <= today) return trip.end_date;
  return today < trip.start_date ? trip.start_date : today;
}

export type TripPrompt = { kind: 'start' | 'finish'; trip: Trip; switchFrom: Trip | null };

/** The launch reminder to show, if any. It only ever asks; nothing switches by itself. */
export function tripPrompt(
  trips: Trip[], today: string, startAsked: string[], finishAskedOn: string | null
): TripPrompt | null {
  const on = trips.find(t => t.status === 'on') ?? null;
  if (on && on.end_date !== null && on.end_date < today && finishAskedOn !== today) {
    return { kind: 'finish', trip: on, switchFrom: null };
  }
  const starting = trips
    .filter(t =>
      t.status === 'planned' && t.start_date <= today &&
      (t.end_date === null || t.end_date >= today) && !startAsked.includes(t.id))
    .sort(newestStartFirst)[0];
  return starting ? { kind: 'start', trip: starting, switchFrom: on } : null;
}
