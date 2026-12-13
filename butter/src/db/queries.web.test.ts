import { describe, it, expect, beforeEach } from 'vitest';
import { installMemoryStorage, installThrowingStorage, MemoryStorage } from '../test/memoryStorage';
import { initWebStore, insertExpense, getSaveHealthy, onSaveHealthChange } from './queries.web';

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

  it('starts in memory, unhealthy, when the browser blocks storage entirely', () => {
    installThrowingStorage();
    expect(() => initWebStore()).not.toThrow();
    expect(getSaveHealthy()).toBe(false);
    expect(() => insertExpense(expense('a'))).not.toThrow();
  });
});
