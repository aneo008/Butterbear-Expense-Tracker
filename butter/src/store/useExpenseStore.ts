import { create } from 'zustand';
import { InvestState, ConvertResult, emptyInvestState } from '../lib/investMath';
import { Category } from '../constants/categories';
import {
  Expense,
  GameState,
  getAllCategories,
  getGameState,
  getRecentExpenses,
  getTodayTotal,
  insertExpense,
  updateExpense,
  deleteExpense,
  addCategory,
  updateGameStateAfterLog,
  claimChest as claimChestQuery,
  getOwnedItems,
  getEquippedItems,
  buyItem as buyItemQuery,
  sellItem as sellItemQuery,
  equipItem as equipItemQuery,
  unequipItem as unequipItemQuery,
  equipLook as equipLookQuery,
  getInvestState,
  investCoinsIn as investCoinsInQuery,
  investCoinsOut as investCoinsOutQuery,
  finishLessonDeck as finishLessonDeckQuery,
  markInvestSeen as markInvestSeenQuery,
  devSetGameState as devSetGameStateQuery,
  devResetAll as devResetAllQuery,
  getSnapshot,
  replaceAllData,
  getMeta,
  setMeta,
  getAllMeta,
  replaceAllMeta,
  getIncome,
  setIncome as setIncomeQuery,
  getAllocations,
  addAllocation as addAllocationQuery,
  updateAllocation as updateAllocationQuery,
  deleteAllocation as deleteAllocationQuery,
  getAllocationGroups,
  addAllocationGroup as addAllocationGroupQuery,
  updateAllocationGroup as updateAllocationGroupQuery,
  deleteAllocationGroup as deleteAllocationGroupQuery,
  getSalaryHistory,
  addSalary as addSalaryQuery,
  deleteSalary as deleteSalaryQuery,
  getIncomeEvents,
  addIncomeEvent as addIncomeEventQuery,
  updateIncomeEvent as updateIncomeEventQuery,
  deleteIncomeEvent as deleteIncomeEventQuery,
  getIncomeOverrides,
  addIncomeOverride as addIncomeOverrideQuery,
  deleteIncomeOverride as deleteIncomeOverrideQuery,
  getAllocationHistory,
  addAllocationHistory as addAllocationHistoryQuery,
  deleteAllocationHistory as deleteAllocationHistoryQuery,
  getAllocationAmountHistory,
  addAllocationAmountHistory as addAllocationAmountHistoryQuery,
  deleteAllocationAmountHistory as deleteAllocationAmountHistoryQuery,
  getTrips,
  addTrip as addTripQuery,
  updateTrip as updateTripQuery,
  setTripStatus as setTripStatusQuery,
  deleteTrip as deleteTripQuery,
} from '../db/queries';
import { DevPatch, ExpenseInput, Trip, TripFields, TripStatus, Allocation, AllocationGroup, SalaryRow, IncomeEvent, IncomeOverride, AllocationHistoryRow, AllocationAmountHistoryRow } from '../db/types';
import { serializeBackup, parseBackup } from '../lib/backup';
import { packDevBackup, unpackDevBackup } from '../lib/devSandbox';

const DEV_BACKUP_KEY = 'dev_backup';

// Put back what enterDevSandbox saved: data always; settings when the restore
// point has them (a v1.7.3 one doesn't — then only the sandbox key is cleared).
// Returns false when there was nothing to restore.
function restoreDevBackup(): boolean {
  const raw = getMeta(DEV_BACKUP_KEY);
  if (!raw) return false;
  const { data, meta } = unpackDevBackup(raw);
  replaceAllData(parseBackup(data));
  if (meta) replaceAllMeta(meta); // also drops DEV_BACKUP_KEY (it was never in `meta`)
  else setMeta(DEV_BACKUP_KEY, '');
  return true;
}
import { todayISO } from '../lib/date';
import { Slot, EquippedMap } from '../constants/storeItems';
import { dailyCap } from '../lib/streak';

export type CelebrationTier = 'normal' | 'big';
export type Celebration = {
  tier: CelebrationTier;
  reason: string | null; // milestone label for the speech bubble (big only)
  coinsEarned: number;    // coins gained this log (chests excluded — they pay on claim)
  capReached: boolean;    // this log pushed today's earnings to the scaled daily cap
  chestDay: number | null; // milestone day whose chest went pending this log (null if none)
};

const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365];

function pendingChestsOf(gs: GameState): number[] {
  try { return JSON.parse(gs.pending_chests || '[]'); } catch { return []; }
}

// Decide the celebration tier (and cap/chest signals) by diffing game state.
function computeCelebration(prev: GameState, next: GameState): Celebration {
  const coinsEarned = Math.max(0, next.coins - prev.coins);
  const firstLogToday = prev.last_log_date !== todayISO();
  const hitStreak = STREAK_MILESTONES.includes(next.streak_count) && next.streak_count !== prev.streak_count;
  const newLongest = next.longest_streak > prev.longest_streak && next.longest_streak >= 3;
  const crossedCoins = Math.floor(next.coins / 100) > Math.floor(prev.coins / 100);

  // Cap is reached when this log crosses the scaled daily cap. Skip the first log
  // of the day — coins_earned_today resets to 0 then, so prev is stale and a
  // single first log can never fill the cap.
  const cap = dailyCap(next.streak_count);
  const capReached = !firstLogToday && prev.coins_earned_today < cap && next.coins_earned_today >= cap;
  // v1.7.2: a chest was EARNED this log iff this log put it into pending — the
  // coins land later, on the explicit claim. (Chests stay once-ever, so a
  // re-reached milestone still yields nothing.)
  const chestDay =
    pendingChestsOf(next).includes(next.streak_count) && !pendingChestsOf(prev).includes(next.streak_count)
      ? next.streak_count
      : null;

  let tier: CelebrationTier = 'normal';
  let reason: string | null = null;
  if (hitStreak)         { tier = 'big'; reason = `${next.streak_count}-day streak! 🔥`; }
  else if (newLongest)   { tier = 'big'; reason = `New best streak: ${next.longest_streak} days! ⭐`; }
  else if (firstLogToday) { tier = 'big'; reason = 'First log today! 🧈'; }
  else if (crossedCoins) { tier = 'big'; reason = `${Math.floor(next.coins / 100) * 100} coins! 🪙`; }

  return { tier, reason, coinsEarned, capReached, chestDay };
}

type ExpenseStore = {
  expenses: Expense[];
  todayTotal: number;
  categories: Category[];
  gameState: GameState;
  // Phase 4: wardrobe state (separate from gameState to avoid regressions)
  ownedItems: string[];       // item IDs the user owns
  equippedItems: EquippedMap; // {slot → itemId} currently worn
  // Phase 5: budget/income context
  income: number | null;      // legacy base salary ("since forever"; salaryHistory overrides)
  allocations: Allocation[];  // set-asides & recurring payments (recurring + one-off)
  allocationGroups: AllocationGroup[]; // recurring-payment groups (Insurance, Subscriptions…)
  salaryHistory: SalaryRow[]; // v1.5.4: effective-from salary changes
  incomeEvents: IncomeEvent[]; // v1.5.4: month-tagged bonuses / extra income
  incomeOverrides: IncomeOverride[]; // v1.5.6: per-month keyed-in income
  allocationHistory: AllocationHistoryRow[]; // v1.5.9: recorded historical actuals (record-only)
  allocationAmountHistory: AllocationAmountHistoryRow[]; // v1.6.5: effective-dated amount/percent changes (feeds budget math)
  trips: Trip[]; // v1.9.4: newest start date first
  investState: InvestState; // v1.9.0: Invest wallet, tour/lesson progress
  isAddSheetOpen: boolean;
  editingExpense: Expense | null;
  // Bumped on every data mutation so screens that query SQLite directly
  // (e.g. Insights, the category detail screen) can refresh after an edit
  // made through the global modal sheet, which fires no navigation focus event.
  dataVersion: number;
  // Bumped only when a NEW expense is added (not edit/delete), so Home can fire
  // Butter's celebration. Home watches this and ignores the initial 0.
  celebrationSignal: number;
  // Details of the most recent log's celebration (tier/reason/coins). Home reads
  // this when celebrationSignal changes.
  lastCelebration: Celebration;

  loadData: () => void;
  addExpense: (expense: ExpenseInput) => void;
  // v1.7.2: pay out a pending milestone chest. Returns false if it wasn't
  // pending (already claimed, or stale UI) — callers can skip the celebration.
  claimChest: (day: number) => boolean;
  editExpense: (id: string, fields: ExpenseInput) => void;
  removeExpense: (id: string) => void;
  createCategory: (fields: { name: string; icon: string; color: string }) => Category;
  openAddSheet: () => void;
  openEditSheet: (expense: Expense) => void;
  closeAddSheet: () => void;
  // Phase 4: wardrobe actions
  buyItem: (itemId: string, price: number) => boolean;
  sellItem: (itemId: string, price: number) => number;
  equipItem: (itemId: string, slot: Slot) => void;
  unequipItem: (slot: Slot) => void;
  equipLook: (equipped: EquippedMap) => void;
  // v1.9.0 Invest actions
  investCoinsIn: (coins: number) => ConvertResult;
  investCoinsOut: (coins: number) => ConvertResult;
  finishLessonDeck: (deckId: string) => number;
  markInvestSeen: (kind: 'tour' | 'jit', key: number | string) => void;
  // Phase 5: budget actions
  setIncome: (value: number | null) => void;
  addAllocation: (fields: Omit<Allocation, 'id'>) => string;
  updateAllocation: (id: string, fields: Omit<Allocation, 'id'>) => void;
  deleteAllocation: (id: string) => void;
  addAllocationGroup: (fields: Omit<AllocationGroup, 'id'>) => string;
  updateAllocationGroup: (id: string, fields: Omit<AllocationGroup, 'id'>) => void;
  deleteAllocationGroup: (id: string) => void;
  addSalary: (fields: Omit<SalaryRow, 'id'>) => void;
  deleteSalary: (id: string) => void;
  addIncomeEvent: (fields: Omit<IncomeEvent, 'id'>) => void;
  updateIncomeEvent: (id: string, fields: Omit<IncomeEvent, 'id'>) => void;
  deleteIncomeEvent: (id: string) => void;
  addIncomeOverride: (fields: Omit<IncomeOverride, 'id'>) => void;
  deleteIncomeOverride: (id: string) => void;
  addAllocationHistory: (fields: Omit<AllocationHistoryRow, 'id'>) => void;
  deleteAllocationHistory: (id: string) => void;
  addAllocationAmountHistory: (fields: Omit<AllocationAmountHistoryRow, 'id'>) => void;
  deleteAllocationAmountHistory: (id: string) => void;
  // v1.9.4 trips
  addTrip: (fields: Omit<Trip, 'id' | 'created_at'>) => string;
  updateTrip: (id: string, fields: TripFields, recalc: boolean) => void;
  setTripStatus: (id: string, status: TripStatus) => void;
  deleteTrip: (id: string) => void;
  // Dev tools
  devActive: boolean; // dev sandbox in effect this session (changes revert on exit)
  devSetGameState: (patch: DevPatch) => void;
  devResetAll: () => void;
  enterDevSandbox: () => void;
  leaveDevSandbox: () => void;
  recoverDevOrphan: () => void;
};

export const useExpenseStore = create<ExpenseStore>((set, get) => ({
  expenses: [],
  todayTotal: 0,
  categories: [],
  gameState: {
    streak_count: 0,
    last_log_date: null,
    longest_streak: 0,
    total_entries: 0,
    coins: 0,
    coins_earned_today: 0,
    claimed_chests: '[]',
    pending_chests: '[]',
  },
  ownedItems: [],
  equippedItems: {},
  income: null,
  allocations: [],
  allocationGroups: [],
  salaryHistory: [],
  incomeEvents: [],
  incomeOverrides: [],
  allocationHistory: [],
  allocationAmountHistory: [],
  trips: [],
  investState: emptyInvestState(),
  isAddSheetOpen: false,
  editingExpense: null,
  dataVersion: 0,
  celebrationSignal: 0,
  lastCelebration: { tier: 'normal', reason: null, coinsEarned: 0, capReached: false, chestDay: null },
  devActive: false,

  loadData: () => {
    const expenses = getRecentExpenses(30);
    const todayTotal = getTodayTotal();
    const categories = getAllCategories();
    const gameState = getGameState();
    const ownedItems = getOwnedItems();
    const equippedItems = getEquippedItems();
    const income = getIncome();
    const allocations = getAllocations();
    const allocationGroups = getAllocationGroups();
    const salaryHistory = getSalaryHistory();
    const incomeEvents = getIncomeEvents();
    const incomeOverrides = getIncomeOverrides();
    const allocationHistory = getAllocationHistory();
    const allocationAmountHistory = getAllocationAmountHistory();
    const trips = getTrips();
    const investState = getInvestState();
    set({ expenses, todayTotal, categories, gameState, ownedItems, equippedItems, income, allocations, allocationGroups, salaryHistory, incomeEvents, incomeOverrides, allocationHistory, allocationAmountHistory, trips, investState, dataVersion: get().dataVersion + 1 });
  },

  addExpense: (expense) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const prev = getGameState();
    insertExpense({ ...expense, id });
    updateGameStateAfterLog();
    const next = getGameState();
    const celebration = computeCelebration(prev, next);
    get().loadData();
    set({ celebrationSignal: get().celebrationSignal + 1, lastCelebration: celebration });
  },

  claimChest: (day) => {
    const ok = claimChestQuery(day);
    if (ok) get().loadData();
    return ok;
  },

  editExpense: (id, fields) => {
    // Editing an existing entry does not award coins or touch the streak.
    updateExpense(id, fields);
    get().loadData();
  },

  removeExpense: (id) => {
    // Deleting does not refund coins or recompute the streak (kept intentionally simple).
    deleteExpense(id);
    get().loadData();
  },

  createCategory: (fields) => {
    const cat = addCategory(fields);
    // Refresh categories so the new one is available everywhere.
    set({ categories: getAllCategories() });
    return cat;
  },

  openAddSheet: () => set({ isAddSheetOpen: true, editingExpense: null }),
  openEditSheet: (expense) => set({ isAddSheetOpen: true, editingExpense: expense }),
  closeAddSheet: () => set({ isAddSheetOpen: false }),

  // v1.9.0 Invest — same pattern as the wardrobe: persist, then refresh on success.
  investCoinsIn: (coins) => {
    const r = investCoinsInQuery(coins);
    if (r.ok) get().loadData();
    return r;
  },
  investCoinsOut: (coins) => {
    const r = investCoinsOutQuery(coins, todayISO());
    if (r.ok) get().loadData();
    return r;
  },
  finishLessonDeck: (deckId) => {
    const paid = finishLessonDeckQuery(deckId);
    if (paid > 0) get().loadData();
    return paid;
  },
  markInvestSeen: (kind, key) => {
    markInvestSeenQuery(kind, key);
    get().loadData();
  },

  // Phase 4: wardrobe actions — each persists via the query then refreshes store
  buyItem: (itemId, price) => {
    const ok = buyItemQuery(itemId, price);
    if (ok) get().loadData();
    return ok;
  },
  sellItem: (itemId, price) => {
    const refund = sellItemQuery(itemId, price);
    if (refund > 0) get().loadData();
    return refund;
  },
  equipItem: (itemId, slot) => {
    equipItemQuery(itemId, slot);
    get().loadData();
  },
  unequipItem: (slot) => {
    unequipItemQuery(slot);
    get().loadData();
  },
  equipLook: (equipped) => {
    equipLookQuery(equipped);
    get().loadData();
  },

  // Phase 5: budget/income + set-asides
  setIncome: (value) => {
    setIncomeQuery(value);
    get().loadData();
  },
  addAllocation: (fields) => {
    const id = `alloc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    addAllocationQuery({ id, ...fields });
    get().loadData();
    return id;
  },
  updateAllocation: (id, fields) => {
    updateAllocationQuery(id, fields);
    get().loadData();
  },
  deleteAllocation: (id) => {
    deleteAllocationQuery(id);
    get().loadData();
  },
  addAllocationGroup: (fields) => {
    const id = `group-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    addAllocationGroupQuery({ id, ...fields });
    get().loadData();
    return id;
  },
  updateAllocationGroup: (id, fields) => {
    updateAllocationGroupQuery(id, fields);
    get().loadData();
  },
  deleteAllocationGroup: (id) => {
    deleteAllocationGroupQuery(id);
    get().loadData();
  },
  addSalary: (fields) => {
    const id = `sal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    addSalaryQuery({ id, ...fields });
    get().loadData();
  },
  deleteSalary: (id) => {
    deleteSalaryQuery(id);
    get().loadData();
  },
  addIncomeEvent: (fields) => {
    const id = `inc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    addIncomeEventQuery({ id, ...fields });
    get().loadData();
  },
  updateIncomeEvent: (id, fields) => {
    updateIncomeEventQuery(id, fields);
    get().loadData();
  },
  deleteIncomeEvent: (id) => {
    deleteIncomeEventQuery(id);
    get().loadData();
  },
  addIncomeOverride: (fields) => {
    const id = `ovr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    addIncomeOverrideQuery({ id, ...fields });
    get().loadData();
  },
  deleteIncomeOverride: (id) => {
    deleteIncomeOverrideQuery(id);
    get().loadData();
  },
  addAllocationHistory: (fields) => {
    const id = `alloc-hist-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    addAllocationHistoryQuery({ id, ...fields });
    get().loadData();
  },
  deleteAllocationHistory: (id) => {
    deleteAllocationHistoryQuery(id);
    get().loadData();
  },
  addAllocationAmountHistory: (fields) => {
    const id = `alloc-amt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    addAllocationAmountHistoryQuery({ id, ...fields });
    get().loadData();
  },
  deleteAllocationAmountHistory: (id) => {
    deleteAllocationAmountHistoryQuery(id);
    get().loadData();
  },

  // v1.9.4 trips
  addTrip: (fields) => {
    const id = `trip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    addTripQuery({ ...fields, id, created_at: new Date().toISOString() });
    get().loadData();
    return id;
  },
  updateTrip: (id, fields, recalc) => {
    updateTripQuery(id, fields, recalc);
    get().loadData();
  },
  setTripStatus: (id, status) => {
    setTripStatusQuery(id, status);
    get().loadData();
  },
  deleteTrip: (id) => {
    deleteTripQuery(id);
    get().loadData();
  },

  // Dev tools
  devSetGameState: (patch) => {
    // Safety: never mutate real data outside the sandbox (e.g. if the dev panel
    // is still mounted after Exit reverted the sandbox).
    if (!get().devActive) return;
    devSetGameStateQuery(patch);
    get().loadData();
  },
  devResetAll: () => {
    if (!get().devActive) return;
    // Preserve the sandbox restore point (in app_meta) so Exit can still revert this wipe.
    devResetAllQuery([DEV_BACKUP_KEY]);
    get().loadData();
  },

  // Dev sandbox: snapshot real data AND settings on enter, restore both on exit, so
  // nothing done in dev mode persists. The restore point lives in app_meta so it
  // survives a crash (v1.8.0: it now carries settings too — see lib/devSandbox).
  enterDevSandbox: () => {
    if (!getMeta(DEV_BACKUP_KEY)) {
      const { [DEV_BACKUP_KEY]: _ignored, ...meta } = getAllMeta();
      setMeta(DEV_BACKUP_KEY, packDevBackup(serializeBackup(getSnapshot()), meta));
    }
    set({ devActive: true });
  },
  leaveDevSandbox: () => {
    if (restoreDevBackup()) get().loadData();
    set({ devActive: false });
  },
  // Cold-start safety: if a sandbox backup is left over (app closed mid-session),
  // restore real data so dev changes can never leak out. Caller refreshes after.
  recoverDevOrphan: () => {
    restoreDevBackup();
  },
}));
