import { describe, it, expect } from 'vitest';
import { serializeBackup, parseBackup } from './backup';
import { fullSnapshot } from '../test/fixtures';

describe('parseBackup', () => {
  it('round-trips a snapshot with a row in every table', () => {
    const snap = fullSnapshot();
    expect(parseBackup(serializeBackup(snap))).toEqual(snap);
  });
  it('loads an old backup that predates the money tables', () => {
    const { expenses, categories, game_state, budget } = fullSnapshot();
    const parsed = parseBackup(JSON.stringify({ version: 1, exportedAt: 'x', expenses, categories, game_state, budget }));
    expect(parsed.allocations).toEqual([]);
    expect(parsed.salary_history).toEqual([]);
    expect(parsed.allocation_amount_history).toEqual([]);
  });
  it('rejects a backup from a newer app version', () => {
    expect(() => parseBackup(JSON.stringify({ version: 2, expenses: [], categories: [] }))).toThrow('newer version');
  });
  it('rejects a corrupted row and names its position', () => {
    const snap = fullSnapshot();
    const bad = { ...snap, version: 1, expenses: [{ ...snap.expenses[0], amount: '5' }] };
    expect(() => parseBackup(JSON.stringify(bad))).toThrow('entry 1');
  });
  it('rejects text that is not JSON', () => {
    expect(() => parseBackup('{oops')).toThrow("This file isn't valid JSON.");
  });
});
