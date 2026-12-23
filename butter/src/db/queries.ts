import { getDb } from './database';
import { Category } from '../constants/categories';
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

export function insertExpense(expense: Omit<Expense, 'created_at'>): void {
  const db = getDb();
  db.runSync(
    `INSERT INTO expenses (id, amount, category_id, note, spent_at, created_at, trip_id, original_amount, original_currency)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      expense.id, expense.amount, expense.category_id, expense.note ?? null, expense.spent_at, new Date().toISOString(),
      expense.trip_id ?? null, expense.original_amount ?? null, expense.original_currency ?? null,
    ]
  );
}

export function updateExpense(id: string, fields: ExpenseInput): void {
  const db = getDb();
  db.runSync(
    `UPDATE expenses SET amount = ?, category_id = ?, note = ?, spent_at = ?,
       trip_id = ?, original_amount = ?, original_currency = ? WHERE id = ?`,
    [
      fields.amount, fields.category_id, fields.note ?? null, fields.spent_at,
      fields.trip_id ?? null, fields.original_amount ?? null, fields.original_currency ?? null, id,
    ]
  );
}

export function deleteExpense(id: string): void {
  const db = getDb();
  db.runSync('DELETE FROM expenses WHERE id = ?', [id]);
}

export function getRecentExpenses(limit = 30): Expense[] {
  const db = getDb();
  return db.getAllSync<Expense>(
    'SELECT * FROM expenses ORDER BY spent_at DESC, created_at DESC LIMIT ?',
    [limit]
  );
}

/** Every expense, newest first. Used by the full-history view. */
export function getAllExpenses(): Expense[] {
  const db = getDb();
  return db.getAllSync<Expense>(
    'SELECT * FROM expenses ORDER BY spent_at DESC, created_at DESC'
  );
}

export function getTodayTotal(): number {
  const db = getDb();
  const today = todayISO();
  const row = db.getFirstSync<{ total: number }>(
    'SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE spent_at = ?',
    [today]
  );
  return row?.total ?? 0;
}

/** The YYYY-MM of the earliest expense, or null if there are none. */
export function getEarliestExpenseMonth(): string | null {
  const db = getDb();
  const row = db.getFirstSync<{ min: string | null }>(
    'SELECT MIN(spent_at) as min FROM expenses'
  );
  return row?.min ? row.min.slice(0, 7) : null;
}

/** All expenses in a category for a given YYYY-MM, newest first. Month views leave
 *  trips out (v1.9.4); see getTripsInMonth. */
export function getExpensesByCategoryForMonth(categoryId: string, month: string): Expense[] {
  return ordinaryExpenses(getAllExpenses(), getTrips())
    .filter(e => e.category_id === categoryId && e.spent_at.slice(0, 7) === month);
}

/** Total spend per YYYY-MM within [start, end] inclusive, trips left out. Months with
 *  no expenses are absent — callers fill gaps (TrendBars wants a continuous axis). */
export function getMonthlyTotals(start: string, end: string): { month: string; total: number }[] {
  const totals = new Map<string, number>();
  for (const e of ordinaryExpenses(getAllExpenses(), getTrips())) {
    const m = e.spent_at.slice(0, 7);
    if (m < start || m > end) continue;
    totals.set(m, (totals.get(m) ?? 0) + e.amount);
  }
  return Array.from(totals.entries()).map(([month, total]) => ({ month, total }));
}

/** Spending grouped by category for a given YYYY-MM, biggest first, trips left out. */
export function getMonthBreakdown(month: string): CategoryBreakdownRow[] {
  return breakdown(ordinaryExpenses(getAllExpenses(), getTrips()).filter(e => e.spent_at.slice(0, 7) === month));
}

/** v1.6.2: a whole year by category, biggest first. Counts each trip in the year it started. */
export function getYearBreakdown(year: number): CategoryBreakdownRow[] {
  return breakdown(yearExpenses(getAllExpenses(), getTrips(), year));
}

/** v1.6.2: the single biggest everyday expense (trips left out) within [start, end], or null. */
export function getTopExpense(start: string, end: string): Expense | null {
  let top: Expense | null = null;
  for (const e of ordinaryExpenses(getAllExpenses(), getTrips())) {
    if (e.spent_at < start || e.spent_at > end) continue;
    if (!top || e.amount > top.amount || (e.amount === top.amount && e.spent_at > top.spent_at)) top = e;
  }
  return top;
}

// ---- v1.9.4: trips (keep in lockstep with queries.web.ts) ----

export function getTrips(): Trip[] {
  return getDb().getAllSync<Trip>('SELECT * FROM trips ORDER BY start_date DESC');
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
  getDb().runSync("UPDATE trips SET status = 'planned' WHERE status = 'on' AND id != ?", [id]);
}

function insertTripRaw(t: Trip, orIgnore: boolean): void {
  getDb().runSync(
    `INSERT ${orIgnore ? 'OR IGNORE ' : ''}INTO trips (id, name, start_date, end_date, currency, rate, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [t.id, t.name, t.start_date, t.end_date ?? null, t.currency, t.rate ?? null, t.status, t.created_at]
  );
}

export function addTrip(trip: Trip): void {
  getDb().withTransactionSync(() => {
    if (trip.status === 'on') demoteOthers(trip.id);
    insertTripRaw(trip, false);
  });
}

/** Expenses in this trip that were typed in its currency (these lock the currency). */
export function foreignEntryCount(tripId: string): number {
  return getDb().getFirstSync<{ c: number }>(
    'SELECT COUNT(*) as c FROM expenses WHERE trip_id = ? AND original_currency IS NOT NULL',
    [tripId]
  )?.c ?? 0;
}

/** `recalc` also re-converts the foreign entries already logged. */
export function updateTrip(id: string, fields: TripFields, recalc: boolean): void {
  const db = getDb();
  db.withTransactionSync(() => {
    const t = db.getFirstSync<Trip>('SELECT * FROM trips WHERE id = ?', [id]);
    if (!t) return;
    db.runSync('UPDATE trips SET name = ?, start_date = ?, end_date = ? WHERE id = ?', [
      fields.name, fields.start_date, fields.end_date, id,
    ]);
    // Entries typed in the old currency would become nonsense under a new one.
    if (fields.currency !== t.currency && foreignEntryCount(id) > 0) return;
    db.runSync('UPDATE trips SET currency = ?, rate = ? WHERE id = ?', [fields.currency, fields.rate, id]);
    if (!recalc || fields.rate === null) return;
    const rows = db.getAllSync<{ id: string; original_amount: number }>(
      'SELECT id, original_amount FROM expenses WHERE trip_id = ? AND original_currency = ? AND original_amount IS NOT NULL',
      [id, fields.currency]
    );
    for (const r of rows) {
      db.runSync('UPDATE expenses SET amount = ? WHERE id = ?', [recalcSgd(r.original_amount, fields.rate), r.id]);
    }
  });
}

export function setTripStatus(id: string, status: TripStatus): void {
  const db = getDb();
  db.withTransactionSync(() => {
    const t = db.getFirstSync<Trip>('SELECT * FROM trips WHERE id = ?', [id]);
    if (!t) return;
    if (status === 'on') demoteOthers(id);
    const end = status === 'finished' ? finishedEndDate(t, todayISO()) : t.end_date;
    db.runSync('UPDATE trips SET status = ?, end_date = ? WHERE id = ?', [status, end, id]);
  });
}

/** The trip's expenses are kept; they go back to being ordinary ones. */
export function deleteTrip(id: string): void {
  const db = getDb();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM trips WHERE id = ?', [id]);
    db.runSync('UPDATE expenses SET trip_id = NULL WHERE trip_id = ?', [id]);
  });
}

export function getAllCategories(): Category[] {
  const db = getDb();
  // Rank by usage in the last 30 days (most used first); unused categories fall
  // to the bottom in their original sort_order. Nothing is ever hidden.
  return db.getAllSync<Category>(
    `SELECT c.id, c.name, c.icon, c.color, c.is_custom, c.sort_order
     FROM categories c
     LEFT JOIN expenses e
       ON e.category_id = c.id
      AND e.spent_at >= date('now', '-30 days')
     GROUP BY c.id
     ORDER BY COUNT(e.id) DESC, c.sort_order ASC`
  );
}

export function addCategory(fields: { name: string; icon: string; color: string }): Category {
  const db = getDb();
  const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const row = db.getFirstSync<{ maxOrder: number | null }>(
    'SELECT MAX(sort_order) as maxOrder FROM categories'
  );
  const sortOrder = (row?.maxOrder ?? 0) + 1;
  db.runSync(
    'INSERT INTO categories (id, name, icon, color, is_custom, sort_order) VALUES (?, ?, ?, ?, 1, ?)',
    [id, fields.name, fields.icon, fields.color, sortOrder]
  );
  return { id, name: fields.name, icon: fields.icon, color: fields.color, is_custom: 1, sort_order: sortOrder };
}

export function getGameState(): GameState {
  const db = getDb();
  return db.getFirstSync<GameState>('SELECT * FROM game_state WHERE id = 1') ?? {
    streak_count: 0,
    last_log_date: null,
    longest_streak: 0,
    total_entries: 0,
    coins: WELCOME_GRANT,
    coins_earned_today: 0,
    claimed_chests: '[]',
    pending_chests: '[]',
  };
}

export function updateGameStateAfterLog(): void {
  const db = getDb();
  const today = todayISO();
  const gs = getGameState();

  let newStreak = gs.streak_count;
  let newLongest = gs.longest_streak;
  let coinsEarnedToday = gs.coins_earned_today;

  const isFirstLogToday = gs.last_log_date !== today;

  if (isFirstLogToday) {
    // Continue the streak if yesterday was logged, otherwise reset to 1.
    const yesterdayISO = addDaysISO(today, -1);
    newStreak = gs.last_log_date === yesterdayISO ? gs.streak_count + 1 : 1;
    newLongest = Math.max(newStreak, gs.longest_streak);
    coinsEarnedToday = 0; // fresh day
  }

  // Multiplier-based per-log reward, clamped to the streak-scaled daily cap.
  const coinsEarned = coinsForLog(newStreak, isFirstLogToday);
  const cap = dailyCap(newStreak);
  const actualCoins = Math.min(coinsEarned, Math.max(0, cap - coinsEarnedToday));

  // Once-EVER milestone chest on the first log of a milestone day (Phase 5f:
  // claims are recorded so cycling streaks can't re-farm them). v1.7.2: the chest
  // now goes PENDING — coins land only when the user claims it (ChestClaimSheet /
  // StreakSheet), so the reward is an action, not a silent credit.
  // NOTE: keep this logic in lockstep with queries.web.ts.
  let claimed: number[]; let pending: number[];
  try { claimed = JSON.parse(gs.claimed_chests || '[]'); } catch { claimed = []; }
  try { pending = JSON.parse(gs.pending_chests || '[]'); } catch { pending = []; }
  if (isFirstLogToday && !claimed.includes(newStreak) && !pending.includes(newStreak) && chestFor(newStreak) > 0) {
    pending.push(newStreak);
  }

  db.runSync(
    `UPDATE game_state SET
      streak_count = ?,
      last_log_date = ?,
      longest_streak = ?,
      total_entries = total_entries + 1,
      coins = coins + ?,
      coins_earned_today = ?,
      claimed_chests = ?,
      pending_chests = ?
    WHERE id = 1`,
    [newStreak, today, newLongest, actualCoins, coinsEarnedToday + actualCoins, JSON.stringify(claimed), JSON.stringify(pending)]
  );
}

const CHEST_BACKFILL_KEY = 'chest_backfill_v1';

/**
 * v1.7.3: one-time backfill for users who predate the `claimed_chests` ledger
 * (v1.5.3). Their old milestones were paid but never recorded, so v1.7.2 would
 * offer those gifts again on a rebuilt streak — the exact repeat-reward this
 * feature exists to prevent. Marks every milestone at or below `longest_streak`
 * as claimed. Idempotent via an app_meta flag; never pays coins, never touches
 * pending. NOTE: keep in lockstep with queries.web.ts.
 */
export function backfillClaimedChests(): void {
  if (getMeta(CHEST_BACKFILL_KEY) === '1') return;
  const db = getDb();
  const gs = getGameState();
  let claimed: number[];
  try { claimed = JSON.parse(gs.claimed_chests || '[]'); } catch { claimed = []; }
  const next = backfilledClaims(gs.longest_streak, claimed);
  if (next.length !== claimed.length) {
    db.runSync('UPDATE game_state SET claimed_chests = ? WHERE id = 1', [JSON.stringify(next)]);
  }
  setMeta(CHEST_BACKFILL_KEY, '1');
}

/**
 * v1.7.2: claim a pending milestone chest — moves the day pending → claimed and
 * pays its coins. Returns false (no-op) if it isn't pending or was already
 * claimed, so double-taps and stale UI can never double-pay.
 * NOTE: keep in lockstep with queries.web.ts.
 */
export function claimChest(day: number): boolean {
  const db = getDb();
  const gs = getGameState();
  let claimed: number[]; let pending: number[];
  try { claimed = JSON.parse(gs.claimed_chests || '[]'); } catch { claimed = []; }
  try { pending = JSON.parse(gs.pending_chests || '[]'); } catch { pending = []; }
  if (!pending.includes(day) || claimed.includes(day)) return false;
  db.runSync(
    'UPDATE game_state SET coins = coins + ?, pending_chests = ?, claimed_chests = ? WHERE id = 1',
    [chestFor(day), JSON.stringify(pending.filter(d => d !== day)), JSON.stringify([...claimed, day])]
  );
  return true;
}

// ---------------------------------------------------------------------------
// Phase 3: data portability (export / backup / restore)
// ---------------------------------------------------------------------------

/** Expenses whose spent_at falls within [start, end] inclusive (YYYY-MM-DD). */
export function getExpensesBetween(start: string, end: string): Expense[] {
  const db = getDb();
  return db.getAllSync<Expense>(
    `SELECT * FROM expenses
     WHERE spent_at >= ? AND spent_at <= ?
     ORDER BY spent_at DESC, created_at DESC`,
    [start, end]
  );
}

export function getBudget(): BudgetRow {
  const db = getDb();
  return db.getFirstSync<BudgetRow>('SELECT monthly_budget, currency FROM budget WHERE id = 1')
    ?? { monthly_budget: null, currency: 'SGD' };
}

// ---- Phase 5: income (reuses the budget.monthly_budget column) ----

export function getIncome(): number | null {
  return getBudget().monthly_budget;
}

export function setIncome(value: number | null): void {
  const db = getDb();
  db.runSync('UPDATE budget SET monthly_budget = ? WHERE id = 1', [value]);
}

// ---- Phase 5: set-asides (allocations) ----

export function getAllocations(): Allocation[] {
  const db = getDb();
  return db.getAllSync<Allocation>(
    `SELECT id, label, amount, note, kind, month, group_id, cycle, due_day, due_month, info_only,
            percent, percent_incl_bonus
     FROM allocations ORDER BY kind DESC, label`
  ) ?? [];
}

function insertAllocationRaw(a: Allocation): void {
  const db = getDb();
  db.runSync(
    `INSERT INTO allocations (id, label, amount, note, kind, month, group_id, cycle, due_day, due_month, info_only, percent, percent_incl_bonus)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      a.id, a.label, a.amount, a.note ?? null, a.kind, a.month ?? null,
      a.group_id ?? null, a.cycle ?? null, a.due_day ?? null, a.due_month ?? null,
      a.info_only ?? null, a.percent ?? null, a.percent_incl_bonus ?? null,
    ]
  );
}

export function addAllocation(a: Allocation): void {
  insertAllocationRaw(a);
}

export function updateAllocation(id: string, fields: Omit<Allocation, 'id'>): void {
  const db = getDb();
  db.runSync(
    `UPDATE allocations SET label = ?, amount = ?, note = ?, kind = ?, month = ?,
       group_id = ?, cycle = ?, due_day = ?, due_month = ?, info_only = ?,
       percent = ?, percent_incl_bonus = ?
     WHERE id = ?`,
    [
      fields.label, fields.amount, fields.note ?? null, fields.kind, fields.month ?? null,
      fields.group_id ?? null, fields.cycle ?? null, fields.due_day ?? null, fields.due_month ?? null,
      fields.info_only ?? null, fields.percent ?? null, fields.percent_incl_bonus ?? null,
      id,
    ]
  );
}

/** Deleting an allocation also deletes its recorded + amount history (no UI home without a parent). */
export function deleteAllocation(id: string): void {
  const db = getDb();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM allocations WHERE id = ?', [id]);
    db.runSync('DELETE FROM allocation_history WHERE allocation_id = ?', [id]);
    db.runSync('DELETE FROM allocation_amount_history WHERE allocation_id = ?', [id]);
  });
}

// ---- Phase 5b: recurring-payment groups ----

export function getAllocationGroups(): AllocationGroup[] {
  const db = getDb();
  return db.getAllSync<AllocationGroup>(
    'SELECT id, name, icon, sort_order FROM allocation_groups ORDER BY sort_order, name'
  ) ?? [];
}

function insertAllocationGroupRaw(g: AllocationGroup): void {
  const db = getDb();
  db.runSync(
    'INSERT INTO allocation_groups (id, name, icon, sort_order) VALUES (?, ?, ?, ?)',
    [g.id, g.name, g.icon, g.sort_order ?? 0]
  );
}

export function addAllocationGroup(g: AllocationGroup): void {
  insertAllocationGroupRaw(g);
}

export function updateAllocationGroup(id: string, fields: Omit<AllocationGroup, 'id'>): void {
  const db = getDb();
  db.runSync(
    'UPDATE allocation_groups SET name = ?, icon = ?, sort_order = ? WHERE id = ?',
    [fields.name, fields.icon, fields.sort_order ?? 0, id]
  );
}

/** Delete a group; its member payments become ungrouped (never deleted). */
export function deleteAllocationGroup(id: string): void {
  const db = getDb();
  db.withTransactionSync(() => {
    db.runSync('UPDATE allocations SET group_id = NULL WHERE group_id = ?', [id]);
    db.runSync('DELETE FROM allocation_groups WHERE id = ?', [id]);
  });
}

// ---- v1.5.4: per-month income (salary history + income events) ----

export function getSalaryHistory(): SalaryRow[] {
  const db = getDb();
  return db.getAllSync<SalaryRow>(
    'SELECT id, from_month, amount FROM salary_history ORDER BY from_month'
  ) ?? [];
}

/** One salary per effective-month: replaces any existing row with the same from_month. */
export function addSalary(row: SalaryRow): void {
  const db = getDb();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM salary_history WHERE from_month = ?', [row.from_month]);
    db.runSync(
      'INSERT INTO salary_history (id, from_month, amount) VALUES (?, ?, ?)',
      [row.id, row.from_month, row.amount]
    );
  });
}

export function deleteSalary(id: string): void {
  const db = getDb();
  db.runSync('DELETE FROM salary_history WHERE id = ?', [id]);
}

export function getIncomeEvents(): IncomeEvent[] {
  const db = getDb();
  return db.getAllSync<IncomeEvent>(
    'SELECT id, label, amount, month FROM income_events ORDER BY month DESC, label'
  ) ?? [];
}

function insertIncomeEventRaw(e: IncomeEvent, orIgnore = false): void {
  const db = getDb();
  db.runSync(
    `INSERT ${orIgnore ? 'OR IGNORE ' : ''}INTO income_events (id, label, amount, month) VALUES (?, ?, ?, ?)`,
    [e.id, e.label, e.amount, e.month]
  );
}

export function addIncomeEvent(e: IncomeEvent): void {
  insertIncomeEventRaw(e);
}

export function updateIncomeEvent(id: string, fields: Omit<IncomeEvent, 'id'>): void {
  const db = getDb();
  db.runSync(
    'UPDATE income_events SET label = ?, amount = ?, month = ? WHERE id = ?',
    [fields.label, fields.amount, fields.month, id]
  );
}

export function deleteIncomeEvent(id: string): void {
  const db = getDb();
  db.runSync('DELETE FROM income_events WHERE id = ?', [id]);
}

// ---- v1.5.6: per-month income overrides ----

export function getIncomeOverrides(): IncomeOverride[] {
  const db = getDb();
  return db.getAllSync<IncomeOverride>(
    'SELECT id, month, amount FROM income_overrides ORDER BY month DESC'
  ) ?? [];
}

/** One override per month: replaces any existing row for that month. */
export function addIncomeOverride(row: IncomeOverride): void {
  const db = getDb();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM income_overrides WHERE month = ?', [row.month]);
    db.runSync(
      'INSERT INTO income_overrides (id, month, amount) VALUES (?, ?, ?)',
      [row.id, row.month, row.amount]
    );
  });
}

export function deleteIncomeOverride(id: string): void {
  const db = getDb();
  db.runSync('DELETE FROM income_overrides WHERE id = ?', [id]);
}

// ---- v1.5.9: allocation history (record-only per-month actuals) ----

export function getAllocationHistory(allocationId?: string): AllocationHistoryRow[] {
  const db = getDb();
  if (allocationId) {
    return db.getAllSync<AllocationHistoryRow>(
      'SELECT id, allocation_id, month, amount FROM allocation_history WHERE allocation_id = ? ORDER BY month DESC',
      [allocationId]
    ) ?? [];
  }
  return db.getAllSync<AllocationHistoryRow>(
    'SELECT id, allocation_id, month, amount FROM allocation_history ORDER BY month DESC'
  ) ?? [];
}

/** One record per (allocation_id, month): replaces any existing row for that pair. */
export function addAllocationHistory(row: AllocationHistoryRow): void {
  const db = getDb();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM allocation_history WHERE allocation_id = ? AND month = ?', [row.allocation_id, row.month]);
    db.runSync(
      'INSERT INTO allocation_history (id, allocation_id, month, amount) VALUES (?, ?, ?, ?)',
      [row.id, row.allocation_id, row.month, row.amount]
    );
  });
}

export function deleteAllocationHistory(id: string): void {
  const db = getDb();
  db.runSync('DELETE FROM allocation_history WHERE id = ?', [id]);
}

// ---- v1.6.5: allocation amount history (effective-dated config — feeds budget math) ----

export function getAllocationAmountHistory(allocationId?: string): AllocationAmountHistoryRow[] {
  const db = getDb();
  if (allocationId) {
    return db.getAllSync<AllocationAmountHistoryRow>(
      'SELECT id, allocation_id, from_month, amount, percent FROM allocation_amount_history WHERE allocation_id = ? ORDER BY from_month',
      [allocationId]
    ) ?? [];
  }
  return db.getAllSync<AllocationAmountHistoryRow>(
    'SELECT id, allocation_id, from_month, amount, percent FROM allocation_amount_history ORDER BY from_month'
  ) ?? [];
}

/** One change per (allocation_id, from_month): replaces any existing row for that pair. */
export function addAllocationAmountHistory(row: AllocationAmountHistoryRow): void {
  const db = getDb();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM allocation_amount_history WHERE allocation_id = ? AND from_month = ?', [row.allocation_id, row.from_month]);
    db.runSync(
      'INSERT INTO allocation_amount_history (id, allocation_id, from_month, amount, percent) VALUES (?, ?, ?, ?, ?)',
      [row.id, row.allocation_id, row.from_month, row.amount ?? null, row.percent ?? null]
    );
  });
}

export function deleteAllocationAmountHistory(id: string): void {
  const db = getDb();
  db.runSync('DELETE FROM allocation_amount_history WHERE id = ?', [id]);
}

/** Full game_state row (all columns) for backups. */
export function getGameStateFull(): GameStateFull {
  const db = getDb();
  return db.getFirstSync<GameStateFull>('SELECT * FROM game_state WHERE id = 1') ?? {
    streak_count: 0,
    last_log_date: null,
    longest_streak: 0,
    total_entries: 0,
    coins: 0,
    coins_earned_today: 0,
    claimed_chests: '[]',
    pending_chests: '[]',
    owned_items: '[]',
    equipped_items: '{}',
    story_progress: 0,
    invest_state: '{}',
  };
}

/** Read the complete app state for a JSON backup. */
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

function insertCategoryRaw(c: Category, orIgnore: boolean): void {
  const db = getDb();
  db.runSync(
    `INSERT ${orIgnore ? 'OR IGNORE ' : ''}INTO categories (id, name, icon, color, is_custom, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
    [c.id, c.name, c.icon, c.color, c.is_custom ?? 0, c.sort_order ?? 0]
  );
}

function insertExpenseRaw(e: Expense, orIgnore: boolean): void {
  const db = getDb();
  db.runSync(
    `INSERT ${orIgnore ? 'OR IGNORE ' : ''}INTO expenses (id, amount, category_id, note, spent_at, created_at, trip_id, original_amount, original_currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      e.id, e.amount, e.category_id, e.note ?? null, e.spent_at, e.created_at,
      e.trip_id ?? null, e.original_amount ?? null, e.original_currency ?? null,
    ]
  );
}

/** Full restore: wipe expenses + categories and load everything from the backup. */
export function replaceAllData(snap: Snapshot): void {
  const db = getDb();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM expenses');
    db.runSync('DELETE FROM categories');
    for (const c of snap.categories) insertCategoryRaw(c, false);
    for (const e of snap.expenses) insertExpenseRaw(e, false);

    const gs = snap.game_state;
    if (gs) {
      db.runSync(
        `UPDATE game_state SET
          streak_count = ?, last_log_date = ?, longest_streak = ?,
          total_entries = ?, coins = ?, coins_earned_today = ?, claimed_chests = ?,
          pending_chests = ?, owned_items = ?, equipped_items = ?, story_progress = ?,
          invest_state = ?
        WHERE id = 1`,
        [
          gs.streak_count, gs.last_log_date, gs.longest_streak,
          gs.total_entries, gs.coins, gs.coins_earned_today, gs.claimed_chests ?? '[]',
          gs.pending_chests ?? '[]', gs.owned_items ?? '[]', gs.equipped_items ?? '{}', gs.story_progress ?? 0,
          gs.invest_state ?? '{}',
        ]
      );
    }
    if (snap.budget) {
      db.runSync('UPDATE budget SET monthly_budget = ?, currency = ? WHERE id = 1', [
        snap.budget.monthly_budget ?? null,
        snap.budget.currency ?? 'SGD',
      ]);
    }

    // Set-asides + payment groups + income tables: native must handle its own
    // tables explicitly (web auto-spreads the snapshot). Wipe + reload so a
    // Replace fully restores them.
    db.runSync('DELETE FROM allocations');
    for (const a of snap.allocations ?? []) insertAllocationRaw(a);
    db.runSync('DELETE FROM allocation_groups');
    for (const g of snap.allocation_groups ?? []) insertAllocationGroupRaw(g);
    db.runSync('DELETE FROM salary_history');
    for (const s of snap.salary_history ?? []) {
      db.runSync('INSERT INTO salary_history (id, from_month, amount) VALUES (?, ?, ?)', [s.id, s.from_month, s.amount]);
    }
    db.runSync('DELETE FROM income_events');
    for (const e of snap.income_events ?? []) insertIncomeEventRaw(e);
    db.runSync('DELETE FROM income_overrides');
    for (const o of snap.income_overrides ?? []) {
      db.runSync('INSERT INTO income_overrides (id, month, amount) VALUES (?, ?, ?)', [o.id, o.month, o.amount]);
    }
    db.runSync('DELETE FROM allocation_history');
    for (const h of snap.allocation_history ?? []) {
      db.runSync(
        'INSERT INTO allocation_history (id, allocation_id, month, amount) VALUES (?, ?, ?, ?)',
        [h.id, h.allocation_id, h.month, h.amount]
      );
    }
    db.runSync('DELETE FROM allocation_amount_history');
    for (const h of snap.allocation_amount_history ?? []) {
      db.runSync(
        'INSERT INTO allocation_amount_history (id, allocation_id, from_month, amount, percent) VALUES (?, ?, ?, ?, ?)',
        [h.id, h.allocation_id, h.from_month, h.amount ?? null, h.percent ?? null]
      );
    }
    db.runSync('DELETE FROM trips');
    for (const t of snap.trips ?? []) insertTripRaw(t, false);
  });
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
 * Merge restore: add HISTORICAL RECORDS from the backup that don't already exist —
 * expenses + categories + income events (matched by id) and salary rows (matched
 * by from_month: one salary per effective-month, so two sources can't create a
 * contradictory history). Leaves game_state, budget and allocations untouched
 * (current config, not records). Returns how many new rows were added.
 */
export function mergeData(snap: Snapshot): MergeResult {
  const db = getDb();
  const count = (table: string) => db.getFirstSync<{ c: number }>(`SELECT COUNT(*) c FROM ${table}`)?.c ?? 0;
  let categoriesAdded = 0;
  let expensesAdded = 0;
  let incomeEventsAdded = 0;
  let salaryRowsAdded = 0;
  let incomeOverridesAdded = 0;
  let allocationHistoryAdded = 0;
  let allocationAmountHistoryAdded = 0;
  let tripsAdded = 0;
  db.withTransactionSync(() => {
    const catBefore = count('categories');
    const expBefore = count('expenses');
    const evtBefore = count('income_events');
    const salBefore = count('salary_history');
    const ovrBefore = count('income_overrides');
    const histBefore = count('allocation_history');
    const amtHistBefore = count('allocation_amount_history');
    for (const c of snap.categories) insertCategoryRaw(c, true);
    for (const e of snap.expenses) insertExpenseRaw(e, true);
    for (const ev of snap.income_events ?? []) insertIncomeEventRaw(ev, true);
    for (const s of snap.salary_history ?? []) {
      db.runSync(
        `INSERT INTO salary_history (id, from_month, amount)
         SELECT ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM salary_history WHERE from_month = ?)`,
        [s.id, s.from_month, s.amount, s.from_month]
      );
    }
    for (const o of snap.income_overrides ?? []) {
      db.runSync(
        `INSERT INTO income_overrides (id, month, amount)
         SELECT ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM income_overrides WHERE month = ?)`,
        [o.id, o.month, o.amount, o.month]
      );
    }
    // allocation_history: dedupe by (allocation_id, month); skip rows whose
    // allocation doesn't exist locally (no parent to attach to, e.g. wrong device/export).
    for (const h of snap.allocation_history ?? []) {
      db.runSync(
        `INSERT INTO allocation_history (id, allocation_id, month, amount)
         SELECT ?, ?, ?, ?
         WHERE EXISTS (SELECT 1 FROM allocations WHERE id = ?)
           AND NOT EXISTS (SELECT 1 FROM allocation_history WHERE allocation_id = ? AND month = ?)`,
        [h.id, h.allocation_id, h.month, h.amount, h.allocation_id, h.allocation_id, h.month]
      );
    }
    // allocation_amount_history: same dedupe/orphan-guard pattern, keyed on
    // (allocation_id, from_month).
    for (const h of snap.allocation_amount_history ?? []) {
      db.runSync(
        `INSERT INTO allocation_amount_history (id, allocation_id, from_month, amount, percent)
         SELECT ?, ?, ?, ?, ?
         WHERE EXISTS (SELECT 1 FROM allocations WHERE id = ?)
           AND NOT EXISTS (SELECT 1 FROM allocation_amount_history WHERE allocation_id = ? AND from_month = ?)`,
        [h.id, h.allocation_id, h.from_month, h.amount ?? null, h.percent ?? null, h.allocation_id, h.allocation_id, h.from_month]
      );
    }
    // trips: by id. An incoming trip never takes over as the one that's on.
    const tripBefore = count('trips');
    for (const t of snap.trips ?? []) {
      const anotherOn = t.status === 'on' &&
        db.getFirstSync<{ id: string }>("SELECT id FROM trips WHERE status = 'on' LIMIT 1") != null;
      insertTripRaw({ ...t, status: anotherOn ? 'planned' : t.status }, true);
    }
    tripsAdded = count('trips') - tripBefore;
    categoriesAdded = count('categories') - catBefore;
    expensesAdded = count('expenses') - expBefore;
    incomeEventsAdded = count('income_events') - evtBefore;
    salaryRowsAdded = count('salary_history') - salBefore;
    incomeOverridesAdded = count('income_overrides') - ovrBefore;
    allocationHistoryAdded = count('allocation_history') - histBefore;
    allocationAmountHistoryAdded = count('allocation_amount_history') - amtHistBefore;
  });
  return { categoriesAdded, expensesAdded, incomeEventsAdded, salaryRowsAdded, incomeOverridesAdded, allocationHistoryAdded, allocationAmountHistoryAdded, tripsAdded };
}

// ---- save health (v1.8.0) ----
// The web layer tracks whether its last localStorage write succeeded. SQLite
// writes throw on failure instead, so native always reports healthy.

export function getSaveHealthy(): boolean {
  return true;
}

export function onSaveHealthChange(_listener: (healthy: boolean) => void): () => void {
  return () => {};
}

// ---- unreadable stored data (v1.8.0) ----
// A web-only concern: localStorage holds the whole database as one text blob
// that can be unreadable. SQLite has no equivalent, so native is always 'ok'.

export function getStorageStatus(): StorageStatus {
  return 'ok';
}

export function getUnreadableRaw(): string | null {
  return null;
}

export function startFresh(): void {}

export function restoreFromUnreadable(_snap: Snapshot): void {}

// ---- app_meta key/value (last backup date, future flags) ----

export function getMeta(key: string): string | null {
  const db = getDb();
  return db.getFirstSync<{ value: string }>('SELECT value FROM app_meta WHERE key = ?', [key])?.value ?? null;
}

export function setMeta(key: string, value: string): void {
  const db = getDb();
  db.runSync(
    'INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value]
  );
}

/** Every settings flag, as a plain object. */
export function getAllMeta(): Record<string, string> {
  const db = getDb();
  const rows = db.getAllSync<{ key: string; value: string }>('SELECT key, value FROM app_meta');
  return Object.fromEntries(rows.map(r => [r.key, r.value]));
}

/** Replace ALL settings flags with exactly these (keys not listed are removed). */
export function replaceAllMeta(meta: Record<string, string>): void {
  const db = getDb();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM app_meta');
    for (const [key, value] of Object.entries(meta)) {
      db.runSync('INSERT INTO app_meta (key, value) VALUES (?, ?)', [key, value]);
    }
  });
}

// ---------------------------------------------------------------------------
// Dev tools (developer panel) — direct state mutation for testing.
// ---------------------------------------------------------------------------

const DEV_COLUMNS = [
  'coins', 'streak_count', 'longest_streak', 'last_log_date', 'coins_earned_today',
  'owned_items', 'equipped_items', 'claimed_chests', 'pending_chests',
] as const;

/** Directly patch game_state fields (whitelisted columns only). */
export function devSetGameState(patch: DevPatch): void {
  const db = getDb();
  const keys = Object.keys(patch).filter(k => (DEV_COLUMNS as readonly string[]).includes(k));
  if (!keys.length) return;
  const sets = keys.map(k => `${k} = ?`).join(', ');
  const vals = keys.map(k => (patch as Record<string, unknown>)[k]);
  db.runSync(`UPDATE game_state SET ${sets} WHERE id = 1`, vals as never[]);
}

/** Wipe everything to a fresh-install state (keeps the seeded categories).
 *  `preserveMetaKeys` are app_meta keys to keep — the dev sandbox's restore point
 *  lives in app_meta, so wiping it would make Exit restore nothing and permanently
 *  lose the user's real data. */
export function devResetAll(preserveMetaKeys: string[] = []): void {
  const db = getDb();
  db.runSync('DELETE FROM expenses');
  db.runSync('DELETE FROM trips');
  if (preserveMetaKeys.length) {
    const holes = preserveMetaKeys.map(() => '?').join(',');
    db.runSync(`DELETE FROM app_meta WHERE key NOT IN (${holes})`, preserveMetaKeys);
  } else {
    db.runSync('DELETE FROM app_meta');
  }
  db.runSync(
    `UPDATE game_state SET streak_count = 0, last_log_date = NULL, longest_streak = 0,
      total_entries = 0, coins = ?, coins_earned_today = 0, claimed_chests = '[]',
      pending_chests = '[]', owned_items = '[]', equipped_items = '{}', invest_state = '{}' WHERE id = 1`,
    [WELCOME_GRANT]
  );
}

// ---------------------------------------------------------------------------
// Phase 4: Wardrobe (buy / equip)
// ---------------------------------------------------------------------------

export function getOwnedItems(): string[] {
  const db = getDb();
  const row = db.getFirstSync<{ owned_items: string }>(
    'SELECT owned_items FROM game_state WHERE id = 1'
  );
  try { return JSON.parse(row?.owned_items ?? '[]'); } catch { return []; }
}

export function getEquippedItems(): EquippedMap {
  const db = getDb();
  const row = db.getFirstSync<{ equipped_items: string }>(
    'SELECT equipped_items FROM game_state WHERE id = 1'
  );
  try { return JSON.parse(row?.equipped_items ?? '{}'); } catch { return {}; }
}

/**
 * Deduct coins and append itemId to owned_items.
 * Returns false (no-op) if already owned or insufficient coins.
 */
export function buyItem(itemId: string, price: number): boolean {
  const db = getDb();
  const row = db.getFirstSync<{ coins: number; owned_items: string }>(
    'SELECT coins, owned_items FROM game_state WHERE id = 1'
  );
  if (!row) return false;
  let owned: string[];
  try { owned = JSON.parse(row.owned_items); } catch { owned = []; }
  if (owned.includes(itemId)) return false;
  if (row.coins < price) return false;
  owned.push(itemId);
  db.runSync(
    'UPDATE game_state SET coins = coins - ?, owned_items = ? WHERE id = 1',
    [price, JSON.stringify(owned)]
  );
  return true;
}

/**
 * Sell an owned item for 50% of its retail price. Unequips it from any slot it's
 * worn in. Returns the refund amount (0 if not owned).
 */
export function sellItem(itemId: string, price: number): number {
  const db = getDb();
  const row = db.getFirstSync<{ owned_items: string; equipped_items: string }>(
    'SELECT owned_items, equipped_items FROM game_state WHERE id = 1'
  );
  if (!row) return 0;
  let owned: string[];
  try { owned = JSON.parse(row.owned_items); } catch { owned = []; }
  if (!owned.includes(itemId)) return 0;
  owned = owned.filter(id => id !== itemId);
  let equipped: EquippedMap;
  try { equipped = JSON.parse(row.equipped_items); } catch { equipped = {}; }
  for (const slot of Object.keys(equipped) as Slot[]) {
    if (equipped[slot] === itemId) delete equipped[slot];
  }
  const refund = Math.floor(price / 2);
  db.runSync(
    'UPDATE game_state SET coins = coins + ?, owned_items = ?, equipped_items = ? WHERE id = 1',
    [refund, JSON.stringify(owned), JSON.stringify(equipped)]
  );
  return refund;
}

/** Set the equipped item for a slot. */
export function equipItem(itemId: string, slot: Slot): void {
  const db = getDb();
  const row = db.getFirstSync<{ equipped_items: string }>(
    'SELECT equipped_items FROM game_state WHERE id = 1'
  );
  let equipped: EquippedMap;
  try { equipped = JSON.parse(row?.equipped_items ?? '{}'); } catch { equipped = {}; }
  equipped = applyEquip(equipped, ITEMS_BY_ID[itemId] ?? { id: itemId, slot });
  db.runSync(
    'UPDATE game_state SET equipped_items = ? WHERE id = 1',
    [JSON.stringify(equipped)]
  );
}

/** Remove an item from the equipped slot. */
export function unequipItem(slot: Slot): void {
  const db = getDb();
  const row = db.getFirstSync<{ equipped_items: string }>(
    'SELECT equipped_items FROM game_state WHERE id = 1'
  );
  let equipped: EquippedMap;
  try { equipped = JSON.parse(row?.equipped_items ?? '{}'); } catch { equipped = {}; }
  delete equipped[slot];
  db.runSync(
    'UPDATE game_state SET equipped_items = ? WHERE id = 1',
    [JSON.stringify(equipped)]
  );
}

/** Replace the entire equipped map (bulk equip, used by Pass C changing room). */
export function equipLook(look: EquippedMap): void {
  const db = getDb();
  db.runSync(
    'UPDATE game_state SET equipped_items = ? WHERE id = 1',
    [JSON.stringify(look)]
  );
}

// ---------------------------------------------------------------------------
// v1.9.0 Invest: wallet (coins ↔ SBD), lesson rewards, seen-flags.
// The rules live in src/lib/investMath.ts. NOTE: keep in lockstep with queries.web.ts.
// ---------------------------------------------------------------------------

function readInvestRow(): { coins: number; state: InvestState } | null {
  const row = getDb().getFirstSync<{ coins: number; invest_state: string | null }>(
    'SELECT coins, invest_state FROM game_state WHERE id = 1'
  );
  return row ? { coins: row.coins, state: parseInvestState(row.invest_state) } : null;
}

function saveInvest(next: InvestState, coinDelta: number): void {
  getDb().runSync(
    'UPDATE game_state SET coins = coins + ?, invest_state = ? WHERE id = 1',
    [coinDelta, JSON.stringify(next)]
  );
}

export function getInvestState(): InvestState {
  return readInvestRow()?.state ?? parseInvestState(null);
}

export function investCoinsIn(coins: number): ConvertResult {
  const row = readInvestRow();
  const r = convertCoinsIn(row?.state ?? parseInvestState(null), coins, row?.coins ?? 0);
  if (r.ok) saveInvest(r.state, -coins);
  return r;
}

export function investCoinsOut(coins: number, today: string): ConvertResult {
  const r = returnCoinsOut(getInvestState(), coins, today);
  if (r.ok) saveInvest(r.state, coins);
  return r;
}

export function finishLessonDeck(deckId: string): number {
  const s = getInvestState();
  if (s.decks_done.includes(deckId)) return 0;
  saveInvest({ ...s, decks_done: [...s.decks_done, deckId] }, LESSON_REWARD);
  return LESSON_REWARD;
}

export function markInvestSeen(kind: 'tour' | 'jit', key: number | string): void {
  const s = getInvestState();
  if (kind === 'tour') {
    if (typeof key !== 'number' || s.tour_seen.includes(key)) return;
    saveInvest({ ...s, tour_seen: [...s.tour_seen, key] }, 0);
  } else {
    if (typeof key !== 'string' || s.jit_seen.includes(key)) return;
    saveInvest({ ...s, jit_seen: [...s.jit_seen, key] }, 0);
  }
}
