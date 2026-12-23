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

describe('invest wallet in backups', () => {
  it('round-trips the wallet', () => {
    const snap = fullSnapshot();
    expect(parseBackup(serializeBackup(snap)).game_state.invest_state).toBe(snap.game_state.invest_state);
  });
  it('accepts a backup with no invest_state', () => {
    const snap = fullSnapshot();
    delete snap.game_state.invest_state;
    expect(parseBackup(serializeBackup(snap)).game_state.invest_state).toBeUndefined();
  });
  it('rejects a null invest_state', () => {
    const snap = fullSnapshot();
    (snap.game_state as unknown as Record<string, unknown>).invest_state = null;
    expect(() => parseBackup(serializeBackup(snap))).toThrow(/progress \(game state\)/);
  });
  it('rejects a non-string invest_state', () => {
    const snap = fullSnapshot();
    (snap.game_state as unknown as Record<string, unknown>).invest_state = 5;
    expect(() => parseBackup(serializeBackup(snap))).toThrow(/progress \(game state\)/);
  });
});

describe('trips in backups', () => {
  const withTrip = (more: object) => {
    const snap = fullSnapshot();
    return JSON.stringify({ ...snap, version: 1, trips: [{ ...snap.trips[0], ...more }] });
  };
  it('loads a backup from before trips', () => {
    const { trips: _trips, ...old } = fullSnapshot();
    expect(parseBackup(JSON.stringify({ ...old, version: 1 })).trips).toEqual([]);
  });
  it('accepts a trip with no rate yet', () => {
    expect(parseBackup(withTrip({ rate: null })).trips[0].rate).toBeNull();
  });
  it.each([{ rate: 0 }, { rate: '115' }, { status: 'maybe' }, { start_date: null }])('rejects a bad trip %j', bad => {
    expect(() => parseBackup(withTrip(bad))).toThrow(/trips/);
  });
  it('rejects a non-number original_amount', () => {
    const snap = fullSnapshot();
    const bad = { ...snap, version: 1, expenses: [{ ...snap.expenses[1], original_amount: '1200' }] };
    expect(() => parseBackup(JSON.stringify(bad))).toThrow(/expenses/);
  });
});
