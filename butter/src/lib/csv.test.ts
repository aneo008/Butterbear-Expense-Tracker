import { describe, it, expect } from 'vitest';
import { expensesToCSV } from './csv';
import { fullSnapshot } from '../test/fixtures';

describe('expensesToCSV', () => {
  it('adds the trip columns last', () => {
    const { expenses, categories, trips } = fullSnapshot();
    const orphan = { ...expenses[1], id: 'x', trip_id: 'gone' };
    const [header, ordinary, onTrip, orphaned] = expensesToCSV([...expenses, orphan], categories, trips).split('\n');
    expect(header).toBe('date,amount,category,note,created_at,trip,original_amount,original_currency');
    expect(ordinary).toBe('2026-12-01,4.50,Food,kopi,2026-12-01T08:00:00.000Z,,,');
    expect(onTrip).toBe('2026-11-03,10.43,Food,ramen,2026-11-03T08:00:00.000Z,Japan,1200,JPY');
    expect(orphaned).toContain(',,1200,JPY');
  });
});
