import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Trip } from '../db/types';

vi.mock('./dialog', () => ({ Alert: { alert: vi.fn() } }));
vi.mock('../db/queries', () => import('../db/queries.web'));

import { addTrip, devResetAll, getTrips } from '../db/queries.web';
import { useExpenseStore } from '../store/useExpenseStore';
import { getStartAsked, turnOnTrip } from './tripActions';
import { tripPrompt } from './tripMath';

const trip = (id: string, more: Partial<Trip>): Trip => ({
  id, name: id, start_date: '2026-12-20', end_date: null, currency: 'SGD', rate: 1, status: 'planned', created_at: 'x', ...more,
});

describe('turnOnTrip', () => {
  beforeEach(() => devResetAll());

  it("doesn't then ask to switch back to the trip just left", () => {
    addTrip(trip('japan', { status: 'on' }));
    addTrip(trip('korea', { start_date: '2026-12-30' }));
    useExpenseStore.setState({ trips: getTrips() });
    turnOnTrip('korea');
    expect(getTrips().find(t => t.id === 'korea')?.status).toBe('on');
    expect(tripPrompt(getTrips(), '2026-12-30', getStartAsked(), null)).toBeNull();
  });
});
