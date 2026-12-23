// Shared test data builders. Test-only — never imported by app code.
import { Allocation, Snapshot } from '../db/types';

export function alloc(fields: Partial<Allocation> & { id: string }): Allocation {
  return {
    label: fields.id,
    amount: 0,
    note: null,
    kind: 'recurring',
    month: null,
    group_id: null,
    cycle: 'monthly',
    due_day: null,
    due_month: null,
    info_only: null,
    percent: null,
    percent_incl_bonus: null,
    ...fields,
  };
}

/** A snapshot with at least one row in every table. */
export function fullSnapshot(): Snapshot {
  return {
    expenses: [{ id: 'e1', amount: 4.5, category_id: 'food', note: 'kopi', spent_at: '2026-12-01', created_at: '2026-12-01T08:00:00.000Z' }, {
      id: 'e2', amount: 10.43, category_id: 'food', note: 'ramen', spent_at: '2026-11-03', created_at: '2026-11-03T08:00:00.000Z',
      trip_id: 'trip1', original_amount: 1200, original_currency: 'JPY',
    }],
    categories: [{ id: 'food', name: 'Food', icon: '🍜', color: '#F5C45E', is_custom: 0, sort_order: 0 }],
    game_state: {
      streak_count: 3, last_log_date: '2026-12-01', longest_streak: 7, total_entries: 12,
      coins: 120, coins_earned_today: 15, claimed_chests: '[3,7]', pending_chests: '[]',
      owned_items: '["party_hat"]', equipped_items: '{"head":"party_hat"}', story_progress: 0,
      invest_state: '{"sbd_cents":200000,"net_coins_invested":20}',
    },
    budget: { monthly_budget: 5000, currency: 'SGD' },
    allocations: [alloc({ id: 'a1', amount: 100, due_day: 15 })],
    allocation_groups: [{ id: 'g1', name: 'Insurance', icon: '🛡️', sort_order: 0 }],
    salary_history: [{ id: 's1', from_month: '2026-06', amount: 6000 }],
    income_events: [{ id: 'i1', label: 'Bonus', amount: 1000, month: '2026-08' }],
    income_overrides: [{ id: 'o1', month: '2026-09', amount: 5500 }],
    allocation_history: [{ id: 'h1', allocation_id: 'a1', month: '2026-07', amount: 100 }],
    allocation_amount_history: [{ id: 'ah1', allocation_id: 'a1', from_month: '2026-07', amount: 120, percent: null }],
    trips: [{
      id: 'trip1', name: 'Japan', start_date: '2026-11-01', end_date: '2026-11-08', currency: 'JPY', rate: 115,
      status: 'finished', created_at: '2026-10-01T08:00:00.000Z',
    }],
  };
}
