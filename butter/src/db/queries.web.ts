// Web implementation of the data layer. Metro resolves this over queries.ts on
// web. It keeps everything in memory and persists to localStorage on every
// mutation — no SQLite/WASM, so it works on static hosts like GitHub Pages.
import { Category, DEFAULT_CATEGORIES } from '../constants/categories';
import { todayISO, addDaysISO } from '../lib/date';
import { coinsForLog, dailyCap, chestFor, backfilledClaims, WELCOME_GRANT } from '../lib/streak';
import {
  Expense,
  GameState,
  CategoryBreakdownRow,
  BudgetRow,
  Allocation,
  AllocationGroup,
  SalaryRow,
  IncomeEvent,
  IncomeOverride,
  AllocationHistoryRow,
  AllocationAmountHistoryRow,
  GameStateFull,
  Snapshot,
  DevPatch,
  StorageStatus,
  ExpenseInput,
  Trip,
  TripFields,
  TripStatus,
} from './types';
import {
  finishedEndDate, recalcSgd, ordinaryExpenses, yearExpenses, breakdown, tripsInMonth, tripsInYear, tripSpentForYear,
} from '../lib/tripMath';
import {
  InvestState, ConvertResult, parseInvestState, convertCoinsIn, returnCoinsOut, LESSON_REWARD,
} from '../lib/investMath';
import { Slot, EquippedMap, ITEMS_BY_ID } from '../constants/storeItems';
import { applyEquip } from '../lib/equip';

export type { StorageStatus, Trip, TripStatus, TripFields, ExpenseInput, Expense, GameState, CategoryBreakdownRow, BudgetRow, Allocation, AllocationGroup, SalaryRow, IncomeEvent, IncomeOverride, AllocationHistoryRow, AllocationAmountHistoryRow, GameStateFull, Snapshot } from './types';

const STORAGE_KEY = 'butter.db.v1';

type DB = {
  expenses: Expense[];
  categories: Category[];
  game_state: GameStateFull;
  budget: BudgetRow;
  allocations: Allocation[];
  allocation_groups: AllocationGroup[];
  salary_history: SalaryRow[];
  income_events: IncomeEvent[];
  income_overrides: IncomeOverride[];
  allocation_history: AllocationHistoryRow[];
  allocation_amount_history: AllocationAmountHistoryRow[];
  trips: Trip[];
  app_meta: Record<string, string>;
};

function defaultGameState(): GameStateFull {
  return {
    streak_count: 0,
    last_log_date: null,
    longest_streak: 0,
    total_entries: 0,
    coins: WELCOME_GRANT,
    coins_earned_today: 0,
    claimed_chests: '[]',
    pending_chests: '[]',
    owned_items: '[]',
    equipped_items: '{}',
    story_progress: 0,
    invest_state: '{}',
  };
}

function freshDB(): DB {
  return {
    expenses: [],
    categories: DEFAULT_CATEGORIES.map(c => ({ ...c })),
    game_state: defaultGameState(),
    budget: { monthly_budget: null, currency: 'SGD' },
    allocations: [],
    allocation_groups: [],
    salary_history: [],
    income_events: [],
    income_overrides: [],
    allocation_history: [],
    allocation_amount_history: [],
    trips: [],
    app_meta: {},
  };
}

let db: DB = freshDB();

// The browser's localStorage, or null when it can't be used. Some browsers throw
// on merely touching it when site data is blocked, so the access is guarded —
// an exception here must never escape and stop the app from starting.
function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

// ---- save health (v1.8.0) ----
// Whether the most recent save actually reached storage. A failed save used to be
// swallowed silently; now it is tracked so the UI can warn (SaveWarningBanner).
let saveHealthy = true;
// Set when storage couldn't even be READ at startup: we don't know what's there,
// so this session never writes (it could overwrite data we never saw).
let storageUnusable = false;
// Set when stored data exists but isn't a Butter database. Its raw text is kept
// here and every write is blocked until the user chooses (RecoveryScreen).
let unreadableRaw: string | null = null;
const saveHealthListeners = new Set<(healthy: boolean) => void>();

function setSaveHealthy(healthy: boolean): void {
  if (healthy === saveHealthy) return; // only announce changes — no repeat warnings
  saveHealthy = healthy;
  saveHealthListeners.forEach(l => l(healthy));
}

/** True while the latest save reached storage. */
export function getSaveHealthy(): boolean {
  return saveHealthy;
}

/** Subscribe to save-health changes; returns an unsubscribe function. */
export function onSaveHealthChange(listener: (healthy: boolean) => void): () => void {
  saveHealthListeners.add(listener);
  return () => { saveHealthListeners.delete(listener); };
}

function persist(): void {
  if (unreadableRaw !== null) return; // never overwrite data we couldn't read
  const ls = storage();
  if (!ls || storageUnusable) {
    setSaveHealthy(false);
    return;
  }
  try {
    ls.setItem(STORAGE_KEY, JSON.stringify(db));
    setSaveHealthy(true);
  } catch {
    // Storage full / unavailable — keep working from memory, but say so.
    setSaveHealthy(false);
  }
}

/** Called by database.web.ts initDatabase(). Loads existing data or seeds. */
export function initWebStore(): void {
  const ls = storage();
  storageUnusable = false;
  unreadableRaw = null;
  let raw: string | null = null;
  try {
    raw = ls ? ls.getItem(STORAGE_KEY) : null;
  } catch {
    storageUnusable = true;
  }
  if (!ls || storageUnusable) {
    db = freshDB();
    setSaveHealthy(false);
    return;
  }
  if (!raw) {
    db = freshDB();
    persist();
    return;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  if (!isButterDB(parsed)) {
    // Not a Butter database. Hold it untouched (in memory AND in storage) and run
    // on an empty in-memory copy until the user picks Restore or Start fresh.
    unreadableRaw = raw;
    db = freshDB();
    return;
  }
  try {
    applyParsed(parsed);
  } catch {
    // Right outer shape, but a row Butter can't load (e.g. a null entry): treat it
    // as unreadable rather than letting startup crash on a blank screen.
    unreadableRaw = raw;
    db = freshDB();
  }
}

/** 'unreadable' while stored data couldn't be read and the user hasn't chosen yet. */
export function getStorageStatus(): StorageStatus {
  return unreadableRaw !== null ? 'unreadable' : 'ok';
}

/** The stored text Butter couldn't read (for "Download it"), or null. */
export function getUnreadableRaw(): string | null {
  return unreadableRaw;
}

/** User chose Start fresh: drop the unreadable data and save an empty database. */
export function startFresh(): void {
  unreadableRaw = null;
  db = freshDB();
  persist();
}

/** User chose Restore: replace the unreadable data with a parsed backup. */
export function restoreFromUnreadable(snap: Snapshot): void {
  unreadableRaw = null;
  db = freshDB();
  replaceAllData(snap);
}

const ARRAY_FIELDS = [
  'expenses', 'categories', 'allocations', 'allocation_groups', 'salary_history',
  'income_events', 'income_overrides', 'allocation_history', 'allocation_amount_history',
  'trips',
] as const;
const OBJECT_FIELDS = ['game_state', 'budget', 'app_meta'] as const;
const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * v1.8.0: is this parsed value something Butter can load? It must be an object,
 * and every known field that IS present must have the right shape — otherwise
 * loading would throw (blank screen) or silently drop the field on the next save.
 * Absent fields are fine (older versions didn't have them).
 */
function isButterDB(parsed: unknown): parsed is Partial<DB> {
  if (!isPlainObject(parsed)) return false;
  for (const f of ARRAY_FIELDS) if (parsed[f] !== undefined && !Array.isArray(parsed[f])) return false;
  for (const f of OBJECT_FIELDS) if (parsed[f] !== undefined && !isPlainObject(parsed[f])) return false;
  return true;
}

// Spread `parsed` FIRST so any field this build doesn't know about (written by
// a newer version of the app that ran against this same localStorage key)
// survives verbatim — a stale-cached bundle can then ignore it, but crucially
// can no longer ERASE it on the next persist(). Only the fields below need
// defaulting/normalization; everything else passes through.
function applyParsed(parsed: Partial<DB>): void {
  db = {
    ...(parsed as DB),
    expenses: parsed.expenses ?? [],
    categories: parsed.categories && parsed.categories.length
      ? parsed.categories
      : DEFAULT_CATEGORIES.map(c => ({ ...c })),
    game_state: { ...defaultGameState(), ...(parsed.game_state ?? {}) },
    budget: parsed.budget ?? { monthly_budget: null, currency: 'SGD' },
    allocations: (parsed.allocations ?? []).map(normalizeAllocation),
    allocation_groups: parsed.allocation_groups ?? [],
    salary_history: parsed.salary_history ?? [],
    income_events: parsed.income_events ?? [],
    income_overrides: parsed.income_overrides ?? [],
    allocation_history: parsed.allocation_history ?? [],
    allocation_amount_history: parsed.allocation_amount_history ?? [],
    trips: parsed.trips ?? [],
    app_meta: parsed.app_meta ?? {},
  };
}

/**
 * Re-sync `db` from localStorage immediately before a mutation, so the change
 * always builds on the freshest saved state instead of a possibly-stale
 * in-memory copy. Guards against two open tabs/instances of the app (e.g. a
 * home-screen PWA + a browser tab) silently clobbering each other's latest
 * edit — whichever mutates second would otherwise overwrite storage with its
 * own stale snapshot, erasing anything the other instance just added (this is
 * exactly how a July income entry and, earlier, a set of recurring payments
 * went missing — not the stale-code field-erasure v1.5.10 fixed, but two
 * current instances racing). No-op if storage is unavailable, empty, or
 * unparseable — mutators still have a valid in-memory `db` to operate on.
 */
function resync(): void {
  // While saves are failing (or storage couldn't be read), memory is AHEAD of
  // storage: re-reading would throw away every unsaved change at the next edit
  // and leave the banner's backup export without them. Another tab's write in
  // this state would hit the same full/blocked storage, so nothing is missed.
  if (!saveHealthy || storageUnusable) return;
  const ls = storage();
  if (!ls) return;
  try {
    const raw = ls.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    // Same rule as initWebStore: a value that isn't a Butter database is ignored.
    if (!isButterDB(parsed)) return;
    applyParsed(parsed);
  } catch {
    // Corrupt read — keep working from the current in-memory copy. Unlike
    // initWebStore this isn't first-load, so resetting here would itself be
    // a data-loss bug.
  }
}

// ---- helpers ----

function byNewest(a: Expense, b: Expense): number {
  if (a.spent_at !== b.spent_at) return a.spent_at < b.spent_at ? 1 : -1;
  if (a.created_at !== b.created_at) return a.created_at < b.created_at ? 1 : -1;
  return 0;
}

function clone<T>(rows: T[]): T[] {
  return rows.map(r => ({ ...r }));
}

// ---- expenses ----

export function insertExpense(expense: Omit<Expense, 'created_at'>): void {
  resync();
  db.expenses.push({ ...expense, note: expense.note ?? null, created_at: new Date().toISOString() });
  persist();
}

export function updateExpense(id: string, fields: ExpenseInput): void {
  resync();
  const e = db.expenses.find(x => x.id === id);
  if (e) {
    e.amount = fields.amount;
    e.category_id = fields.category_id;
    e.note = fields.note ?? null;
    e.spent_at = fields.spent_at;
    e.trip_id = fields.trip_id ?? null;
    e.original_amount = fields.original_amount ?? null;
    e.original_currency = fields.original_currency ?? null;
    persist();
  }
}

export function deleteExpense(id: string): void {
  resync();
  db.expenses = db.expenses.filter(e => e.id !== id);
  persist();
}

export function getRecentExpenses(limit = 30): Expense[] {
  return clone([...db.expenses].sort(byNewest).slice(0, limit));
}

export function getAllExpenses(): Expense[] {
  return clone([...db.expenses].sort(byNewest));
}

export function getTodayTotal(): number {
  const today = todayISO();
  return db.expenses.filter(e => e.spent_at === today).reduce((s, e) => s + e.amount, 0);
}

export function getEarliestExpenseMonth(): string | null {
  if (db.expenses.length === 0) return null;
  let min = db.expenses[0].spent_at;
  for (const e of db.expenses) if (e.spent_at < min) min = e.spent_at;
  return min.slice(0, 7);
}

/** Month views leave trips out (v1.9.4); see getTripsInMonth. */
export function getExpensesByCategoryForMonth(categoryId: string, month: string): Expense[] {
  return clone(
    ordinaryExpenses(db.expenses, db.trips)
      .filter(e => e.category_id === categoryId && e.spent_at.slice(0, 7) === month)
      .sort(byNewest)
  );
}

export function getMonthlyTotals(start: string, end: string): { month: string; total: number }[] {
  const totals = new Map<string, number>();
  for (const e of ordinaryExpenses(db.expenses, db.trips)) {
    const m = e.spent_at.slice(0, 7);
    if (m < start || m > end) continue;
    totals.set(m, (totals.get(m) ?? 0) + e.amount);
  }
  return Array.from(totals.entries()).map(([month, total]) => ({ month, total }));
}

export function getMonthBreakdown(month: string): CategoryBreakdownRow[] {
  return breakdown(ordinaryExpenses(db.expenses, db.trips).filter(e => e.spent_at.slice(0, 7) === month));
}

/** v1.6.2: a whole year by category, biggest first. Counts each trip in the year it started. */
export function getYearBreakdown(year: number): CategoryBreakdownRow[] {
  return breakdown(yearExpenses(db.expenses, db.trips, year));
}

/** v1.6.2: the single biggest everyday expense (trips left out) within [start, end], or null. */
export function getTopExpense(start: string, end: string): Expense | null {
  let top: Expense | null = null;
  for (const e of ordinaryExpenses(db.expenses, db.trips)) {
    if (e.spent_at < start || e.spent_at > end) continue;
    if (!top || e.amount > top.amount || (e.amount === top.amount && e.spent_at > top.spent_at)) {
      top = e;
    }
  }
  return top ? { ...top } : null;
}

// ---- v1.9.4: trips (keep in lockstep with queries.ts) ----

export function getTrips(): Trip[] {
  return clone([...db.trips].sort((a, b) => b.start_date.localeCompare(a.start_date)));
}

// What the months left out, and what the year put back (rules in lib/tripMath).
export function getTripsInMonth(month: string): { trip: Trip; total: number }[] {
  return tripsInMonth(getAllExpenses(), getTrips(), month);
}
export function getTripsInYear(year: number): { trip: Trip; total: number }[] {
  return tripsInYear(getAllExpenses(), getTrips(), year);
}
export function getTripSpentForYear(year: number): number {
  return tripSpentForYear(getAllExpenses(), getTrips(), year);
}

/** A trip's expenses, newest first (optionally one category). */
export function getExpensesForTrip(tripId: string, categoryId?: string): Expense[] {
  return getAllExpenses().filter(e => e.trip_id === tripId && (!categoryId || e.category_id === categoryId));
}

/** Only one trip is on at a time: turning one on puts the other back to planned. */
function demoteOthers(id: string): void {
  for (const t of db.trips) if (t.id !== id && t.status === 'on') t.status = 'planned';
}

export function addTrip(trip: Trip): void {
  resync();
  if (trip.status === 'on') demoteOthers(trip.id);
  db.trips.push({ ...trip });
  persist();
}

/** Expenses in this trip that were typed in its currency (these lock the currency). */
export function foreignEntryCount(tripId: string): number {
  return db.expenses.filter(e => e.trip_id === tripId && e.original_currency != null).length;
}

/** `recalc` also re-converts the foreign entries already logged. */
export function updateTrip(id: string, fields: TripFields, recalc: boolean): void {
  resync();
  const t = db.trips.find(x => x.id === id);
  if (!t) return;
  t.name = fields.name;
  t.start_date = fields.start_date;
  t.end_date = fields.end_date;
  // Entries typed in the old currency would become nonsense under a new one.
  if (fields.currency === t.currency || foreignEntryCount(id) === 0) {
    t.currency = fields.currency;
    t.rate = fields.rate;
    if (recalc && t.rate !== null) {
      for (const e of db.expenses) {
        if (e.trip_id === id && e.original_currency === t.currency && e.original_amount != null) {
          e.amount = recalcSgd(e.original_amount, t.rate);
        }
      }
    }
  }
  persist();
}

export function setTripStatus(id: string, status: TripStatus): void {
  resync();
  const t = db.trips.find(x => x.id === id);
  if (!t) return;
  if (status === 'on') demoteOthers(id);
  if (status === 'finished') t.end_date = finishedEndDate(t, todayISO());
  t.status = status;
  persist();
}

/** The trip's expenses are kept; they go back to being ordinary ones. */
export function deleteTrip(id: string): void {
  resync();
  db.trips = db.trips.filter(t => t.id !== id);
  for (const e of db.expenses) if (e.trip_id === id) e.trip_id = null;
  persist();
}

// ---- categories ----

export function getAllCategories(): Category[] {
  const cutoff = addDaysISO(todayISO(), -30);
  const uses = new Map<string, number>();
  for (const e of db.expenses) {
    if (e.spent_at >= cutoff) uses.set(e.category_id, (uses.get(e.category_id) ?? 0) + 1);
  }
  return clone(
    [...db.categories].sort((a, b) => {
      const ua = uses.get(a.id) ?? 0;
      const ub = uses.get(b.id) ?? 0;
      if (ub !== ua) return ub - ua;
      return (a.sort_order ?? 0) - (b.sort_order ?? 0);
    })
  );
}

export function addCategory(fields: { name: string; icon: string; color: string }): Category {
  resync();
  const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const maxOrder = db.categories.reduce((m, c) => Math.max(m, c.sort_order ?? 0), 0);
  const cat: Category = { id, name: fields.name, icon: fields.icon, color: fields.color, is_custom: 1, sort_order: maxOrder + 1 };
  db.categories.push(cat);
  persist();
  return { ...cat };
}

// ---- game state ----

export function getGameState(): GameState {
  const g = db.game_state;
  return {
    streak_count: g.streak_count,
    last_log_date: g.last_log_date,
    longest_streak: g.longest_streak,
    total_entries: g.total_entries,
    coins: g.coins,
    coins_earned_today: g.coins_earned_today,
    claimed_chests: g.claimed_chests ?? '[]',
    pending_chests: g.pending_chests ?? '[]',
  };
}

export function updateGameStateAfterLog(): void {
  resync();
  const today = todayISO();
  const gs = db.game_state;

  let newStreak = gs.streak_count;
  let newLongest = gs.longest_streak;
  let coinsEarnedToday = gs.coins_earned_today;

  const isFirstLogToday = gs.last_log_date !== today;
  if (isFirstLogToday) {
    const yesterdayISO = addDaysISO(today, -1);
    newStreak = gs.last_log_date === yesterdayISO ? gs.streak_count + 1 : 1;
    newLongest = Math.max(newStreak, gs.longest_streak);
    coinsEarnedToday = 0; // fresh day
  }

  // Multiplier-based per-log reward, clamped to the streak-scaled daily cap.
  const coinsEarned = coinsForLog(newStreak, isFirstLogToday);
  const cap = dailyCap(newStreak);
  const actualCoins = Math.min(coinsEarned, Math.max(0, cap - coinsEarnedToday));

  // Once-EVER milestone chest (Phase 5f: claims recorded so cycling streaks
  // can't re-farm them). v1.7.2: the chest now goes PENDING — coins land only
  // when the user claims it, so the reward is an action, not a silent credit.
  // NOTE: keep this logic in lockstep with queries.ts.
  let claimed: number[]; let pending: number[];
  try { claimed = JSON.parse(gs.claimed_chests || '[]'); } catch { claimed = []; }
  try { pending = JSON.parse(gs.pending_chests || '[]'); } catch { pending = []; }
  if (isFirstLogToday && !claimed.includes(newStreak) && !pending.includes(newStreak) && chestFor(newStreak) > 0) {
    pending.push(newStreak);
  }

  gs.streak_count = newStreak;
  gs.last_log_date = today;
  gs.longest_streak = newLongest;
  gs.total_entries = gs.total_entries + 1;
  gs.coins = gs.coins + actualCoins;
  gs.coins_earned_today = coinsEarnedToday + actualCoins;
  gs.claimed_chests = JSON.stringify(claimed);
  gs.pending_chests = JSON.stringify(pending);
  persist();
}

const CHEST_BACKFILL_KEY = 'chest_backfill_v1';

/**
 * v1.7.3: one-time backfill for users who predate the `claimed_chests` ledger
 * (v1.5.3). Their old milestones were paid but never recorded, so v1.7.2 would
 * offer those gifts again on a rebuilt streak — the exact repeat-reward this
 * feature exists to prevent. Marks every milestone at or below `longest_streak`
 * as claimed. Idempotent via an app_meta flag; never pays coins, never touches
 * pending. NOTE: keep in lockstep with queries.ts.
 */
export function backfillClaimedChests(): void {
  resync();
  if (db.app_meta[CHEST_BACKFILL_KEY] === '1') return;
  const gs = db.game_state;
  let claimed: number[];
  try { claimed = JSON.parse(gs.claimed_chests || '[]'); } catch { claimed = []; }
  const next = backfilledClaims(gs.longest_streak, claimed);
  if (next.length !== claimed.length) gs.claimed_chests = JSON.stringify(next);
  db.app_meta[CHEST_BACKFILL_KEY] = '1';
  persist();
}

/**
 * v1.7.2: claim a pending milestone chest — moves the day pending → claimed and
 * pays its coins. Returns false (no-op) if it isn't pending or was already
 * claimed, so double-taps and stale UI can never double-pay.
 * NOTE: keep in lockstep with queries.ts.
 */
export function claimChest(day: number): boolean {
  resync();
  const gs = db.game_state;
  let claimed: number[]; let pending: number[];
  try { claimed = JSON.parse(gs.claimed_chests || '[]'); } catch { claimed = []; }
  try { pending = JSON.parse(gs.pending_chests || '[]'); } catch { pending = []; }
  if (!pending.includes(day) || claimed.includes(day)) return false;
  gs.coins += chestFor(day);
  gs.pending_chests = JSON.stringify(pending.filter(d => d !== day));
  gs.claimed_chests = JSON.stringify([...claimed, day]);
  persist();
  return true;
}

// ---- Phase 3: portability ----

export function getExpensesBetween(start: string, end: string): Expense[] {
  return clone(
    db.expenses.filter(e => e.spent_at >= start && e.spent_at <= end).sort(byNewest)
  );
}

export function getBudget(): BudgetRow {
  return { ...db.budget };
}

// ---- Phase 5: income (reuses budget.monthly_budget) ----

export function getIncome(): number | null {
  return db.budget.monthly_budget;
}

export function setIncome(value: number | null): void {
  resync();
  db.budget.monthly_budget = value;
  persist();
}

// ---- Phase 5: set-asides (allocations) ----

/** Default the Phase-5b recurring-payment fields (5a rows / old backups lack them). */
function normalizeAllocation(a: Partial<Allocation> & Pick<Allocation, 'id' | 'label' | 'amount' | 'kind'>): Allocation {
  return {
    id: a.id,
    label: a.label,
    amount: a.amount,
    note: a.note ?? null,
    kind: a.kind,
    month: a.month ?? null,
    group_id: a.group_id ?? null,
    cycle: a.cycle ?? null,
    due_day: a.due_day ?? null,
    due_month: a.due_month ?? null,
    info_only: a.info_only ?? null,
    percent: a.percent ?? null,
    percent_incl_bonus: a.percent_incl_bonus ?? null,
  };
}

export function getAllocations(): Allocation[] {
  return clone(db.allocations);
}

export function addAllocation(a: Allocation): void {
  resync();
  db.allocations.push(normalizeAllocation(a));
  persist();
}

export function updateAllocation(id: string, fields: Omit<Allocation, 'id'>): void {
  resync();
  const i = db.allocations.findIndex(a => a.id === id);
  if (i >= 0) {
    db.allocations[i] = normalizeAllocation({ id, ...fields });
    persist();
  }
}

/** Deleting an allocation also deletes its recorded + amount history (no UI home without a parent). */
export function deleteAllocation(id: string): void {
  resync();
  db.allocations = db.allocations.filter(a => a.id !== id);
  db.allocation_history = db.allocation_history.filter(h => h.allocation_id !== id);
  db.allocation_amount_history = db.allocation_amount_history.filter(h => h.allocation_id !== id);
  persist();
}

// ---- Phase 5b: recurring-payment groups ----

export function getAllocationGroups(): AllocationGroup[] {
  return clone(
    [...db.allocation_groups].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name)
    )
  );
}

export function addAllocationGroup(g: AllocationGroup): void {
  resync();
  db.allocation_groups.push({ ...g, sort_order: g.sort_order ?? 0 });
  persist();
}

export function updateAllocationGroup(id: string, fields: Omit<AllocationGroup, 'id'>): void {
  resync();
  const i = db.allocation_groups.findIndex(g => g.id === id);
  if (i >= 0) {
    db.allocation_groups[i] = { id, ...fields, sort_order: fields.sort_order ?? 0 };
    persist();
  }
}

/** Delete a group; its member payments become ungrouped (never deleted). */
export function deleteAllocationGroup(id: string): void {
  resync();
  for (const a of db.allocations) {
    if (a.group_id === id) a.group_id = null;
  }
  db.allocation_groups = db.allocation_groups.filter(g => g.id !== id);
  persist();
}

// ---- v1.5.4: per-month income (salary history + income events) ----

export function getSalaryHistory(): SalaryRow[] {
  return clone([...db.salary_history].sort((a, b) => a.from_month.localeCompare(b.from_month)));
}

/** One salary per effective-month: replaces any existing row with the same from_month. */
export function addSalary(row: SalaryRow): void {
  resync();
  db.salary_history = db.salary_history.filter(s => s.from_month !== row.from_month);
  db.salary_history.push({ ...row });
  persist();
}

export function deleteSalary(id: string): void {
  resync();
  db.salary_history = db.salary_history.filter(s => s.id !== id);
  persist();
}

export function getIncomeEvents(): IncomeEvent[] {
  return clone(
    [...db.income_events].sort((a, b) => b.month.localeCompare(a.month) || a.label.localeCompare(b.label))
  );
}

export function addIncomeEvent(e: IncomeEvent): void {
  resync();
  db.income_events.push({ ...e });
  persist();
}

export function updateIncomeEvent(id: string, fields: Omit<IncomeEvent, 'id'>): void {
  resync();
  const i = db.income_events.findIndex(e => e.id === id);
  if (i >= 0) {
    db.income_events[i] = { id, ...fields };
    persist();
  }
}

export function deleteIncomeEvent(id: string): void {
  resync();
  db.income_events = db.income_events.filter(e => e.id !== id);
  persist();
}

// ---- v1.5.6: per-month income overrides ----

export function getIncomeOverrides(): IncomeOverride[] {
  return clone([...db.income_overrides].sort((a, b) => b.month.localeCompare(a.month)));
}

/** One override per month: replaces any existing row for that month. */
export function addIncomeOverride(row: IncomeOverride): void {
  resync();
  db.income_overrides = db.income_overrides.filter(o => o.month !== row.month);
  db.income_overrides.push({ ...row });
  persist();
}

export function deleteIncomeOverride(id: string): void {
  resync();
  db.income_overrides = db.income_overrides.filter(o => o.id !== id);
  persist();
}

// ---- v1.5.9: allocation history (record-only per-month actuals) ----

export function getAllocationHistory(allocationId?: string): AllocationHistoryRow[] {
  const rows = allocationId
    ? db.allocation_history.filter(h => h.allocation_id === allocationId)
    : db.allocation_history;
  return clone([...rows].sort((a, b) => b.month.localeCompare(a.month)));
}

/** One record per (allocation_id, month): replaces any existing row for that pair. */
export function addAllocationHistory(row: AllocationHistoryRow): void {
  resync();
  db.allocation_history = db.allocation_history.filter(
    h => !(h.allocation_id === row.allocation_id && h.month === row.month)
  );
  db.allocation_history.push({ ...row });
  persist();
}

export function deleteAllocationHistory(id: string): void {
  resync();
  db.allocation_history = db.allocation_history.filter(h => h.id !== id);
  persist();
}

// ---- v1.6.5: allocation amount history (effective-dated config — feeds budget math) ----

export function getAllocationAmountHistory(allocationId?: string): AllocationAmountHistoryRow[] {
  const rows = allocationId
    ? db.allocation_amount_history.filter(h => h.allocation_id === allocationId)
    : db.allocation_amount_history;
  return clone([...rows].sort((a, b) => a.from_month.localeCompare(b.from_month)));
}

/** One change per (allocation_id, from_month): replaces any existing row for that pair. */
export function addAllocationAmountHistory(row: AllocationAmountHistoryRow): void {
  resync();
  db.allocation_amount_history = db.allocation_amount_history.filter(
    h => !(h.allocation_id === row.allocation_id && h.from_month === row.from_month)
  );
  db.allocation_amount_history.push({ ...row });
  persist();
}

export function deleteAllocationAmountHistory(id: string): void {
  resync();
  db.allocation_amount_history = db.allocation_amount_history.filter(h => h.id !== id);
  persist();
}

export function getGameStateFull(): GameStateFull {
  return { ...db.game_state };
}

export function getSnapshot(): Snapshot {
  return {
    expenses: getAllExpenses(),
    categories: getAllCategories(),
    game_state: getGameStateFull(),
    budget: getBudget(),
    allocations: getAllocations(),
    allocation_groups: getAllocationGroups(),
    salary_history: getSalaryHistory(),
    income_events: getIncomeEvents(),
    income_overrides: getIncomeOverrides(),
    allocation_history: getAllocationHistory(),
    allocation_amount_history: getAllocationAmountHistory(),
    trips: getTrips(),
  };
}

export function replaceAllData(snap: Snapshot): void {
  db.expenses = clone(snap.expenses ?? []);
  db.categories = snap.categories && snap.categories.length
    ? clone(snap.categories)
    : DEFAULT_CATEGORIES.map(c => ({ ...c }));
  db.game_state = { ...defaultGameState(), ...(snap.game_state ?? {}) };
  db.budget = snap.budget ?? { monthly_budget: null, currency: 'SGD' };
  db.allocations = (snap.allocations ?? []).map(normalizeAllocation);
  db.allocation_groups = clone(snap.allocation_groups ?? []);
  db.salary_history = clone(snap.salary_history ?? []);
  db.income_events = clone(snap.income_events ?? []);
  db.income_overrides = clone(snap.income_overrides ?? []);
  db.allocation_history = clone(snap.allocation_history ?? []);
  db.allocation_amount_history = clone(snap.allocation_amount_history ?? []);
  db.trips = clone(snap.trips ?? []);
  persist();
}

export type MergeResult = {
  categoriesAdded: number;
  expensesAdded: number;
  incomeEventsAdded: number;
  salaryRowsAdded: number;
  incomeOverridesAdded: number;
  allocationHistoryAdded: number;
  allocationAmountHistoryAdded: number;
  tripsAdded: number;
};

/**
 * Merge = add HISTORICAL RECORDS that don't already exist: expenses, categories
 * and income events by id; salary rows by from_month (one salary per effective-
 * month). game_state, budget and allocations stay untouched (current config).
 * NOTE: keep semantics in lockstep with queries.ts.
 */
export function mergeData(snap: Snapshot): MergeResult {
  resync();
  let categoriesAdded = 0;
  let expensesAdded = 0;
  let incomeEventsAdded = 0;
  let salaryRowsAdded = 0;
  let incomeOverridesAdded = 0;
  let allocationHistoryAdded = 0;
  let allocationAmountHistoryAdded = 0;
  let tripsAdded = 0;
  const catIds = new Set(db.categories.map(c => c.id));
  for (const c of snap.categories ?? []) {
    if (!catIds.has(c.id)) {
      db.categories.push({ ...c });
      catIds.add(c.id);
      categoriesAdded += 1;
    }
  }
  const expIds = new Set(db.expenses.map(e => e.id));
  for (const e of snap.expenses ?? []) {
    if (!expIds.has(e.id)) {
      db.expenses.push({ ...e });
      expIds.add(e.id);
      expensesAdded += 1;
    }
  }
  const evtIds = new Set(db.income_events.map(e => e.id));
  for (const ev of snap.income_events ?? []) {
    if (!evtIds.has(ev.id)) {
      db.income_events.push({ ...ev });
      evtIds.add(ev.id);
      incomeEventsAdded += 1;
    }
  }
  const salMonths = new Set(db.salary_history.map(s => s.from_month));
  for (const s of snap.salary_history ?? []) {
    if (!salMonths.has(s.from_month)) {
      db.salary_history.push({ ...s });
      salMonths.add(s.from_month);
      salaryRowsAdded += 1;
    }
  }
  const ovrMonths = new Set(db.income_overrides.map(o => o.month));
  for (const o of snap.income_overrides ?? []) {
    if (!ovrMonths.has(o.month)) {
      db.income_overrides.push({ ...o });
      ovrMonths.add(o.month);
      incomeOverridesAdded += 1;
    }
  }
  // allocation_history: dedupe by (allocation_id, month); skip rows whose
  // allocation doesn't exist locally (no parent to attach to).
  const allocIds = new Set(db.allocations.map(a => a.id));
  const histKeys = new Set(db.allocation_history.map(h => `${h.allocation_id}|${h.month}`));
  for (const h of snap.allocation_history ?? []) {
    const key = `${h.allocation_id}|${h.month}`;
    if (allocIds.has(h.allocation_id) && !histKeys.has(key)) {
      db.allocation_history.push({ ...h });
      histKeys.add(key);
      allocationHistoryAdded += 1;
    }
  }
  // allocation_amount_history: same pattern, keyed on (allocation_id, from_month).
  const amtHistKeys = new Set(db.allocation_amount_history.map(h => `${h.allocation_id}|${h.from_month}`));
  for (const h of snap.allocation_amount_history ?? []) {
    const key = `${h.allocation_id}|${h.from_month}`;
    if (allocIds.has(h.allocation_id) && !amtHistKeys.has(key)) {
      db.allocation_amount_history.push({ ...h });
      amtHistKeys.add(key);
      allocationAmountHistoryAdded += 1;
    }
  }
  // trips: by id. An incoming trip never takes over as the one that's on.
  const tripIds = new Set(db.trips.map(t => t.id));
  for (const t of snap.trips ?? []) {
    if (tripIds.has(t.id)) continue;
    const anotherOn = t.status === 'on' && db.trips.some(x => x.status === 'on');
    db.trips.push({ ...t, status: anotherOn ? 'planned' : t.status });
    tripIds.add(t.id);
    tripsAdded += 1;
  }
  persist();
  return { categoriesAdded, expensesAdded, incomeEventsAdded, salaryRowsAdded, incomeOverridesAdded, allocationHistoryAdded, allocationAmountHistoryAdded, tripsAdded };
}

// ---- app_meta ----

export function getMeta(key: string): string | null {
  return db.app_meta[key] ?? null;
}

export function setMeta(key: string, value: string): void {
  resync();
  db.app_meta[key] = value;
  persist();
}

/** Every settings flag, as a plain copy. */
export function getAllMeta(): Record<string, string> {
  return { ...db.app_meta };
}

/** Replace ALL settings flags with exactly these (keys not listed are removed). */
export function replaceAllMeta(meta: Record<string, string>): void {
  resync();
  db.app_meta = { ...meta };
  persist();
}

// ---------------------------------------------------------------------------
// Dev tools (developer panel) — direct state mutation for testing.
// ---------------------------------------------------------------------------

/** Directly patch game_state fields. */
export function devSetGameState(patch: DevPatch): void {
  Object.assign(db.game_state, patch);
  persist();
}

/** Wipe everything to a fresh-install state (keeps the seeded categories).
 *  `preserveMetaKeys` are app_meta keys to keep — the dev sandbox's restore point
 *  lives in app_meta, so wiping it would make Exit restore nothing and permanently
 *  lose the user's real data. */
export function devResetAll(preserveMetaKeys: string[] = []): void {
  db.expenses = [];
  db.trips = [];
  const preserved: Record<string, string> = {};
  for (const k of preserveMetaKeys) {
    if (db.app_meta[k] !== undefined) preserved[k] = db.app_meta[k];
  }
  db.app_meta = preserved;
  db.game_state.streak_count = 0;
  db.game_state.last_log_date = null;
  db.game_state.longest_streak = 0;
  db.game_state.total_entries = 0;
  db.game_state.coins = WELCOME_GRANT;
  db.game_state.coins_earned_today = 0;
  db.game_state.claimed_chests = '[]';
  db.game_state.pending_chests = '[]';
  db.game_state.owned_items = '[]';
  db.game_state.equipped_items = '{}';
  db.game_state.invest_state = '{}';
  persist();
}

// ---------------------------------------------------------------------------
// Phase 4: Wardrobe (buy / equip)
// ---------------------------------------------------------------------------

export function getOwnedItems(): string[] {
  try { return JSON.parse(db.game_state.owned_items); } catch { return []; }
}

export function getEquippedItems(): EquippedMap {
  try { return JSON.parse(db.game_state.equipped_items); } catch { return {}; }
}

/**
 * Deduct coins and append itemId to owned_items.
 * Returns false (no-op) if already owned or insufficient coins.
 */
export function buyItem(itemId: string, price: number): boolean {
  resync();
  let owned: string[];
  try { owned = JSON.parse(db.game_state.owned_items); } catch { owned = []; }
  if (owned.includes(itemId)) return false;
  if (db.game_state.coins < price) return false;
  owned.push(itemId);
  db.game_state.owned_items = JSON.stringify(owned);
  db.game_state.coins -= price;
  persist();
  return true;
}

/**
 * Sell an owned item for 50% of its retail price. Unequips it from any slot it's
 * worn in. Returns the refund amount (0 if not owned).
 */
export function sellItem(itemId: string, price: number): number {
  resync();
  let owned: string[];
  try { owned = JSON.parse(db.game_state.owned_items); } catch { owned = []; }
  if (!owned.includes(itemId)) return 0;
  owned = owned.filter(id => id !== itemId);
  let equipped: EquippedMap;
  try { equipped = JSON.parse(db.game_state.equipped_items); } catch { equipped = {}; }
  for (const slot of Object.keys(equipped) as Slot[]) {
    if (equipped[slot] === itemId) delete equipped[slot];
  }
  const refund = Math.floor(price / 2);
  db.game_state.owned_items = JSON.stringify(owned);
  db.game_state.equipped_items = JSON.stringify(equipped);
  db.game_state.coins += refund;
  persist();
  return refund;
}

/** Set the equipped item for a slot. */
export function equipItem(itemId: string, slot: Slot): void {
  resync();
  let equipped: EquippedMap;
  try { equipped = JSON.parse(db.game_state.equipped_items); } catch { equipped = {}; }
  equipped = applyEquip(equipped, ITEMS_BY_ID[itemId] ?? { id: itemId, slot });
  db.game_state.equipped_items = JSON.stringify(equipped);
  persist();
}

/** Remove an item from the equipped slot. */
export function unequipItem(slot: Slot): void {
  resync();
  let equipped: EquippedMap;
  try { equipped = JSON.parse(db.game_state.equipped_items); } catch { equipped = {}; }
  delete equipped[slot];
  db.game_state.equipped_items = JSON.stringify(equipped);
  persist();
}

/** Replace the entire equipped map (bulk equip, used by Pass C changing room). */
export function equipLook(look: EquippedMap): void {
  resync();
  db.game_state.equipped_items = JSON.stringify(look);
  persist();
}

// ---------------------------------------------------------------------------
// v1.9.0 Invest: wallet (coins ↔ SBD), lesson rewards, seen-flags.
// The rules live in src/lib/investMath.ts; these only load, apply and persist.
// NOTE: keep in lockstep with queries.ts.
// ---------------------------------------------------------------------------

export function getInvestState(): InvestState {
  return parseInvestState(db.game_state.invest_state);
}

function saveInvest(next: InvestState, coinDelta: number): void {
  db.game_state.invest_state = JSON.stringify(next);
  db.game_state.coins += coinDelta;
  persist();
}

/** Coins → SBD. Deducts coins in the same write. Writes nothing unless ok. */
export function investCoinsIn(coins: number): ConvertResult {
  resync();
  const r = convertCoinsIn(getInvestState(), coins, db.game_state.coins);
  if (r.ok) saveInvest(r.state, -coins);
  return r;
}

/** SBD → coins under the return rule. Adds coins in the same write. Writes nothing unless ok. */
export function investCoinsOut(coins: number, today: string): ConvertResult {
  resync();
  const r = returnCoinsOut(getInvestState(), coins, today);
  if (r.ok) saveInvest(r.state, coins);
  return r;
}

/** Mark a lesson deck finished. Pays LESSON_REWARD the first time only; returns coins paid. */
export function finishLessonDeck(deckId: string): number {
  resync();
  const s = getInvestState();
  if (s.decks_done.includes(deckId)) return 0;
  saveInvest({ ...s, decks_done: [...s.decks_done, deckId] }, LESSON_REWARD);
  return LESSON_REWARD;
}

/** Record that a tour stage or a just-in-time card was shown. Idempotent. */
export function markInvestSeen(kind: 'tour' | 'jit', key: number | string): void {
  resync();
  const s = getInvestState();
  if (kind === 'tour') {
    if (typeof key !== 'number' || s.tour_seen.includes(key)) return;
    saveInvest({ ...s, tour_seen: [...s.tour_seen, key] }, 0);
  } else {
    if (typeof key !== 'string' || s.jit_seen.includes(key)) return;
    saveInvest({ ...s, jit_seen: [...s.jit_seen, key] }, 0);
  }
}
