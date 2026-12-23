import { describe, it, expect, beforeEach } from 'vitest';
import { installMemoryStorage, installThrowingStorage, MemoryStorage } from '../test/memoryStorage';
import {
  initWebStore, insertExpense, getSaveHealthy, onSaveHealthChange, setMeta, backfillClaimedChests,
  getStorageStatus, getUnreadableRaw, startFresh, restoreFromUnreadable, getSnapshot,
  getInvestState, investCoinsIn, investCoinsOut, finishLessonDeck, markInvestSeen,
  updateExpense, getAllExpenses, getTrips, addTrip, updateTrip, setTripStatus, deleteTrip, foreignEntryCount,
  mergeData, replaceAllData, getMonthlyTotals, getMonthBreakdown, getExpensesByCategoryForMonth, getYearBreakdown,
  getTopExpense, getTodayTotal, getTripsInMonth, getTripsInYear, getTripSpentForYear,
  getExpensesForTrip,
} from './queries.web';
import { emptyInvestState } from '../lib/investMath';
import { fullSnapshot } from '../test/fixtures';
import { Trip } from './types';
import { yearSummary } from '../lib/yearMath';
import { todayISO } from '../lib/date';

const KEY = 'butter.db.v1';
let store: MemoryStorage;
const stored = () => JSON.parse(store.map.get(KEY)!);
const expense = (id: string) => ({ id, amount: 1, category_id: 'food', note: null, spent_at: '2026-12-13' });

beforeEach(() => {
  store = installMemoryStorage();
  initWebStore();
});

describe('web storage — current behaviour', () => {
  it('saves an added expense to localStorage', () => {
    insertExpense(expense('a'));
    expect(stored().expenses.map((e: { id: string }) => e.id)).toEqual(['a']);
  });

  it('keeps a stored field this build does not know about', () => {
    store.map.set(KEY, JSON.stringify({ ...stored(), future_field: [1] }));
    initWebStore();
    insertExpense(expense('a'));
    expect(stored().future_field).toEqual([1]);
  });

  it("builds on another tab's write instead of overwriting it", () => {
    insertExpense(expense('a'));
    const other = stored();
    other.expenses.push({ ...expense('b'), created_at: 'x' });
    store.map.set(KEY, JSON.stringify(other));
    insertExpense(expense('c'));
    expect(stored().expenses.map((e: { id: string }) => e.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('save health', () => {
  it('reports a failed save and recovers on the next good one', () => {
    const seen: boolean[] = [];
    const unsubscribe = onSaveHealthChange(h => seen.push(h));
    store.failWrites(true);
    insertExpense(expense('a'));
    expect(getSaveHealthy()).toBe(false);
    expect(seen).toEqual([false]);

    // Repeated failures must not re-announce (no flicker / nagging).
    insertExpense(expense('b'));
    insertExpense(expense('c'));
    insertExpense(expense('d'));
    expect(seen).toEqual([false]);

    store.failWrites(false);
    insertExpense(expense('e'));
    expect(getSaveHealthy()).toBe(true);
    expect(seen).toEqual([false, true]);
    unsubscribe();
  });

  it('never writes over data it could not read', () => {
    store.map.set(KEY, '{"expenses":[{"id":"real"}]}');
    const ls = globalThis.localStorage as Storage;
    const realGet = ls.getItem;
    ls.getItem = () => { throw new Error('read blocked'); };
    initWebStore();
    ls.getItem = realGet;
    insertExpense(expense('a'));
    expect(store.map.get(KEY)).toBe('{"expenses":[{"id":"real"}]}');
    expect(getSaveHealthy()).toBe(false);
  });

  it('keeps every unsaved change while saves fail, and saves them all once storage recovers', () => {
    insertExpense(expense('saved'));
    store.failWrites(true);
    insertExpense(expense('u1'));
    insertExpense(expense('u2'));
    insertExpense(expense('u3'));
    setMeta('last_backup_at', 'x'); // what the banner's Export does after writing the file
    const ids = (rows: { id: string }[]) => rows.map(e => e.id).sort();
    expect(ids(getSnapshot().expenses)).toEqual(['saved', 'u1', 'u2', 'u3']);

    store.failWrites(false);
    insertExpense(expense('u4'));
    expect(ids(stored().expenses)).toEqual(['saved', 'u1', 'u2', 'u3', 'u4']);
  });

  it('starts in memory, unhealthy, when the browser blocks storage entirely', () => {
    installThrowingStorage();
    expect(() => initWebStore()).not.toThrow();
    expect(getSaveHealthy()).toBe(false);
    expect(() => insertExpense(expense('a'))).not.toThrow();
  });
});

describe('unreadable stored data', () => {
  const loadRaw = (raw: string) => {
    store.map.set(KEY, raw);
    initWebStore();
  };

  it('is held, not replaced, when it is not JSON', () => {
    loadRaw('{not json');
    expect(getStorageStatus()).toBe('unreadable');
    expect(getUnreadableRaw()).toBe('{not json');
    expect(store.map.get(KEY)).toBe('{not json');
  });

  it.each(['null', '[]', '42'])('treats JSON that is not a Butter database (%s) as unreadable', raw => {
    loadRaw(raw);
    expect(getStorageStatus()).toBe('unreadable');
    expect(store.map.get(KEY)).toBe(raw);
  });

  it.each(['{"expenses":{}}', '{"allocations":{}}', '{"game_state":"x"}', '{"app_meta":[]}', '{"allocations":[null]}'])(
    'treats an object with wrong-shaped fields (%s) as unreadable instead of crashing',
    raw => {
      expect(() => loadRaw(raw)).not.toThrow();
      expect(getStorageStatus()).toBe('unreadable');
      expect(store.map.get(KEY)).toBe(raw);
    }
  );

  it('blocks every write, including the startup backfill, until the user decides', () => {
    loadRaw('{not json');
    insertExpense(expense('a'));
    setMeta('x', '1');
    backfillClaimedChests();
    expect(store.map.get(KEY)).toBe('{not json');
    expect(getSaveHealthy()).toBe(true); // blocked is not the same as failed
  });

  it('starts fresh only when asked', () => {
    loadRaw('{not json');
    startFresh();
    expect(getStorageStatus()).toBe('ok');
    expect(getUnreadableRaw()).toBeNull();
    expect(stored().expenses).toEqual([]);
  });

  it('restores a backup over the unreadable data', () => {
    loadRaw('{not json');
    restoreFromUnreadable(fullSnapshot());
    expect(getStorageStatus()).toBe('ok');
    expect(stored().expenses.map((e: { id: string }) => e.id)).toEqual(fullSnapshot().expenses.map(e => e.id));
  });

  it('ignores a non-database value appearing mid-session instead of saving over real data', () => {
    insertExpense(expense('a'));
    store.map.set(KEY, '[]');
    insertExpense(expense('b'));
    expect(stored().expenses.map((e: { id: string }) => e.id)).toEqual(['a', 'b']);
  });

  it('still starts fresh, as ok, when nothing is stored', () => {
    loadRaw('');
    expect(getStorageStatus()).toBe('ok');
  });
});

describe('invest wallet', () => {
  const wallet = () => JSON.parse(stored().game_state.invest_state);

  it('converts coins in and saves both balances', () => {
    expect(stored().game_state.coins).toBe(50); // welcome grant
    expect(investCoinsIn(30).ok).toBe(true);
    expect(stored().game_state.coins).toBe(20);
    expect(wallet().sbd_cents).toBe(300_000);
  });

  it('rejects a bad conversion without writing', () => {
    const before = store.map.get(KEY);
    expect(investCoinsIn(51)).toEqual({ ok: false, reason: 'not_enough_coins' });
    expect(investCoinsIn(0)).toEqual({ ok: false, reason: 'bad_amount' });
    expect(investCoinsOut(1, '2026-12-21')).toEqual({ ok: false, reason: 'over_allowance' });
    expect(store.map.get(KEY)).toBe(before);
  });

  it("conversion builds on another tab's write", () => {
    const other = stored();
    other.expenses.push({ ...expense('b'), created_at: 'x' });
    store.map.set(KEY, JSON.stringify(other));
    investCoinsIn(10);
    expect(stored().expenses.map((e: { id: string }) => e.id)).toEqual(['b']);
    expect(wallet().sbd_cents).toBe(100_000);
  });

  it('returns coins out', () => {
    investCoinsIn(30);
    expect(investCoinsOut(30, '2026-12-21').ok).toBe(true);
    expect(stored().game_state.coins).toBe(50);
    expect(wallet().sbd_cents).toBe(0);
  });

  it('pays a lesson reward once', () => {
    expect(finishLessonDeck('money-in-invest')).toBe(10);
    expect(stored().game_state.coins).toBe(60);
    expect(finishLessonDeck('money-in-invest')).toBe(0);
    expect(stored().game_state.coins).toBe(60);
    expect(getInvestState().decks_done).toEqual(['money-in-invest']);
  });

  it('records what has been seen, once', () => {
    markInvestSeen('tour', 1);
    markInvestSeen('tour', 1);
    markInvestSeen('jit', 'first_coins_in');
    expect(getInvestState().tour_seen).toEqual([1]);
    expect(getInvestState().jit_seen).toEqual(['first_coins_in']);
  });

  it('loads an old database with no invest_state as an empty wallet', () => {
    const old = stored();
    delete old.game_state.invest_state;
    store.map.set(KEY, JSON.stringify(old));
    initWebStore();
    expect(getInvestState()).toEqual(emptyInvestState());
  });
});

describe('bottom slot', () => {
  it('equipping a bottom while the dress is on takes the dress off', async () => {
    const { equipItem, getEquippedItems } = await import('./queries.web');
    const { ITEMS_BY_ID } = await import('../constants/storeItems');
    (ITEMS_BY_ID as Record<string, unknown>).test_skirt = { id: 'test_skirt', name: 'Skirt', slot: 'bottom', price: 1, tier: 'basic', front: '' };
    equipItem('dress', 'body');
    equipItem('test_skirt', 'bottom');
    expect(getEquippedItems()).toEqual({ bottom: 'test_skirt' });
    delete (ITEMS_BY_ID as Record<string, unknown>).test_skirt;
  });

  it('loads a saved bottom whose item no longer exists and draws nothing for it', async () => {
    const { getEquippedItems } = await import('./queries.web');
    const { getLayers } = await import('../constants/mascotLayers');
    store.map.set(KEY, JSON.stringify({ ...stored(), game_state: { ...stored().game_state, equipped_items: '{"bottom":"gone_item"}' } }));
    initWebStore();
    const equipped = getEquippedItems();
    expect(equipped).toEqual({ bottom: 'gone_item' });
    expect(getLayers('happy', 'front', 'rest', 'stand', equipped).bottomItem).toMatch(/^<svg[^>]*><\/svg>$/);
  });
});

describe('buying', () => {
  it('refuses a purchase you cannot afford or already own, leaving coins alone', async () => {
    const { buyItem, devSetGameState, getGameState } = await import('./queries.web');
    devSetGameState({ coins: 100 });
    expect(buyItem('dress', 2200)).toBe(false);
    expect(getGameState().coins).toBe(100);
    expect(buyItem('bow', 50)).toBe(true);
    expect(buyItem('bow', 50)).toBe(false);
    expect(getGameState().coins).toBe(50);
  });
});

it('keeps the Invest wallet and a mixed outfit through purchase, sale and backup restore', async () => {
  const { buyItem, devSetGameState, equipItem, getEquippedItems, getOwnedItems,
    getGameState, sellItem, replaceAllData } = await import('./queries.web');
  const { serializeBackup, parseBackup } = await import('../lib/backup');
  devSetGameState({ coins: 600 });
  expect(investCoinsIn(10).ok).toBe(true);
  expect(buyItem('babydoll_cloud', 600)).toBe(false);
  expect(buyItem('babydoll_gingham', 290)).toBe(true);
  expect(buyItem('mini_skirt', 200)).toBe(true);
  expect(buyItem('mini_skirt', 200)).toBe(false);
  equipItem('babydoll_gingham', 'body');
  equipItem('mini_skirt', 'bottom');
  expect(getInvestState().sbd_cents).toBe(100_000);
  expect(investCoinsIn(10).ok).toBe(true);
  const backup = serializeBackup(getSnapshot());
  expect(sellItem('mini_skirt', 200)).toBe(100);
  expect(getEquippedItems()).toEqual({ body: 'babydoll_gingham' });
  expect(getGameState().coins).toBe(190);
  replaceAllData(parseBackup(backup));
  initWebStore();
  expect(getEquippedItems()).toEqual({ body: 'babydoll_gingham', bottom: 'mini_skirt' });
  expect(getOwnedItems()).toEqual(['babydoll_gingham', 'mini_skirt']);
  expect(getGameState().coins).toBe(90);
  expect(getInvestState().sbd_cents).toBe(200_000);
});

describe('trips', () => {
  const trip = (id: string, more: Partial<Trip> = {}): Trip => ({
    id, name: id, start_date: '2026-06-01', end_date: null, currency: 'JPY', rate: 115,
    status: 'planned', created_at: 'x', ...more,
  });
  const yen = (id: string, tripId: string, original: number, amount: number) => ({
    ...expense(id), amount, trip_id: tripId, original_amount: original, original_currency: 'JPY',
  });
  const status = (id: string) => getTrips().find(t => t.id === id)!.status;
  const byId = (id: string) => getAllExpenses().find(e => e.id === id)!;

  it('loads data saved before trips existed', () => {
    insertExpense(expense('a'));
    const old = stored();
    delete old.trips;
    store.map.set(KEY, JSON.stringify(old));
    initWebStore();
    expect(getTrips()).toEqual([]);
    insertExpense(expense('b'));
    expect(stored().expenses).toHaveLength(2);
    expect(stored().trips).toEqual([]);
  });

  it('only one trip is on', () => {
    addTrip(trip('A', { status: 'on' }));
    addTrip(trip('B', { status: 'on' }));
    expect([status('A'), status('B')]).toEqual(['planned', 'on']);
    setTripStatus('A', 'on');
    expect([status('A'), status('B')]).toEqual(['on', 'planned']);
  });

  it('lists the newest start date first', () => {
    addTrip(trip('old', { start_date: '2025-01-01' }));
    addTrip(trip('new', { start_date: '2026-01-01' }));
    expect(getTrips().map(t => t.id)).toEqual(['new', 'old']);
  });

  it('finishing fills the end date', () => {
    addTrip(trip('A', { status: 'on' }));
    setTripStatus('A', 'finished');
    expect(getTrips()[0]).toMatchObject({ status: 'finished', end_date: todayISO() });
  });

  it('deleting a trip keeps its expenses', () => {
    addTrip(trip('A'));
    insertExpense(yen('e', 'A', 1150, 10));
    deleteTrip('A');
    expect(getTrips()).toEqual([]);
    expect(byId('e')).toMatchObject({ trip_id: null, amount: 10, original_amount: 1150, original_currency: 'JPY' });
  });

  it('recalculates only when asked, and never touches SGD entries', () => {
    addTrip(trip('A'));
    insertExpense(yen('e', 'A', 1150, 10));
    insertExpense({ ...expense('sgd'), amount: 50, trip_id: 'A' });
    const { name, start_date, end_date, currency } = trip('A');
    updateTrip('A', { name, start_date, end_date, currency, rate: 100 }, false);
    expect(byId('e').amount).toBe(10);
    updateTrip('A', { name, start_date, end_date, currency, rate: 100 }, true);
    expect(byId('e').amount).toBe(11.5);
    expect(byId('sgd').amount).toBe(50);
  });

  it('never recalculates to zero', () => {
    addTrip(trip('A'));
    insertExpense(yen('e', 'A', 1, 0.01));
    updateTrip('A', { ...trip('A'), rate: 1000 }, true);
    expect(byId('e').amount).toBe(0.01);
  });

  it('will not change currency once foreign entries exist', () => {
    addTrip(trip('A'));
    insertExpense(yen('e', 'A', 1150, 10));
    expect(foreignEntryCount('A')).toBe(1);
    updateTrip('A', { ...trip('A'), name: 'Renamed', currency: 'EUR', rate: 0.7 }, true);
    expect(getTrips()[0]).toMatchObject({ name: 'Renamed', currency: 'JPY', rate: 115, status: 'planned' });
    expect(byId('e').amount).toBe(10);
  });

  it('saves and clears the trip fields on edit', () => {
    addTrip(trip('A'));
    insertExpense(expense('e'));
    const base = { amount: 10, category_id: 'food', note: null, spent_at: '2026-12-13' };
    updateExpense('e', { ...base, trip_id: 'A', original_amount: 1150, original_currency: 'JPY' });
    expect(byId('e')).toMatchObject({ trip_id: 'A', original_amount: 1150, original_currency: 'JPY' });
    updateExpense('e', base);
    expect(byId('e')).toMatchObject({ trip_id: null, original_amount: null, original_currency: null });
  });

  it('restores trips from a backup', () => {
    addTrip(trip('gone'));
    replaceAllData(fullSnapshot());
    expect(getSnapshot().trips).toEqual(fullSnapshot().trips);
  });

  it('merge adds trips by id, once', () => {
    expect(mergeData(fullSnapshot()).tripsAdded).toBe(1);
    expect(mergeData(fullSnapshot()).tripsAdded).toBe(0);
    expect(getTrips()).toHaveLength(1);
  });

  it('merge never leaves two trips on', () => {
    addTrip(trip('A', { status: 'on' }));
    mergeData({ ...fullSnapshot(), trips: [trip('B', { status: 'on' }), trip('C', { status: 'on' })] });
    expect([status('A'), status('B'), status('C')]).toEqual(['on', 'planned', 'planned']);
  });

  it('is unreadable when trips is not a list', () => {
    store.map.set(KEY, JSON.stringify({ ...stored(), trips: 5 }));
    initWebStore();
    expect(getStorageStatus()).toBe('unreadable');
  });
});

describe('totals with trips', () => {
  const japan: Trip = {
    id: 'japan', name: 'Japan', start_date: '2026-12-28', end_date: '2027-01-05', currency: 'JPY', rate: 115,
    status: 'finished', created_at: 'x',
  };
  const add = (id: string, amount: number, spent_at: string, trip_id: string | null = null) =>
    insertExpense({ id, amount, category_id: 'food', note: null, spent_at, trip_id });
  const ids = (rows: { id: string }[]) => rows.map(e => e.id);

  beforeEach(() => {
    addTrip(japan);
    add('kopi', 10, '2026-12-05');
    add('dinner', 80, '2026-12-06');
    add('flight', 900, '2026-12-07', 'japan');
    add('ramen', 300, '2027-01-03', 'japan');
    add('lunch', 20, '2027-01-20');
  });

  it('months leave trips out', () => {
    expect(getMonthlyTotals('2026-12', '2027-01').sort((a, b) => a.month.localeCompare(b.month)))
      .toEqual([{ month: '2026-12', total: 90 }, { month: '2027-01', total: 20 }]);
    expect(getMonthBreakdown('2026-12')).toEqual([{ category_id: 'food', total: 90, count: 2 }]);
    expect(ids(getExpensesByCategoryForMonth('food', '2026-12'))).toEqual(['dinner', 'kopi']);
    expect(getTripsInMonth('2026-12')).toEqual([{ trip: japan, total: 900 }]);
  });

  it('the year keeps trip food in Food, in the year the trip started', () => {
    expect(getYearBreakdown(2026)).toEqual([{ category_id: 'food', total: 1290, count: 4 }]);
    expect(getYearBreakdown(2027)).toEqual([{ category_id: 'food', total: 20, count: 1 }]);
    expect(getTripsInYear(2026)).toEqual([{ trip: japan, total: 1200 }]);
    expect(getTripSpentForYear(2027)).toBe(0);
  });

  it('the biggest expense leaves trips out', () => {
    expect(getTopExpense('2026-01-01', '2026-12-31')?.id).toBe('dinner');
  });

  it("lists a trip's own expenses, newest first", () => {
    insertExpense({ id: 'cab', amount: 5, category_id: 'transport', note: null, spent_at: '2027-01-04', trip_id: 'japan' });
    expect(ids(getExpensesForTrip('japan'))).toEqual(['cab', 'ramen', 'flight']);
    expect(ids(getExpensesForTrip('japan', 'food'))).toEqual(['ramen', 'flight']);
  });

  it('today still includes trip spending', () => {
    add('now', 5, todayISO());
    add('now-trip', 7, todayISO(), 'japan');
    expect(getTodayTotal()).toBe(12);
  });

  it('the year card and the year chart agree', () => {
    for (const year of [2026, 2027]) {
      const card = yearSummary(year, '2028-01', {
        base: 1000, salaryHistory: [], overrides: [], events: [], allocations: [], allocationAmountHistory: [],
        monthlyTotals: getMonthlyTotals(`${year}-01`, `${year}-12`), tripSpent: getTripSpentForYear(year),
      });
      expect(card.spent).toBe(getYearBreakdown(year).reduce((s, r) => s + r.total, 0));
    }
  });
});
