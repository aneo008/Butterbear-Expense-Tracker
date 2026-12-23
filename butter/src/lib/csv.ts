import { Expense, Trip } from '../db/types';
import { tripOf } from './tripMath';
import { Category } from '../constants/categories';

/** Quote a CSV field when it contains a comma, quote, or newline. */
function escapeField(value: string | number | null): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Encode expenses to CSV with columns: date, amount (SGD), category, note, created_at,
 * then the trip's name and what was typed in its currency (blank when not on a trip).
 * `category` is the human-readable name (resolved from the category list).
 */
export function expensesToCSV(expenses: Expense[], categories: Category[], trips: Trip[]): string {
  const nameById = new Map(categories.map(c => [c.id, c.name]));
  const header = ['date', 'amount', 'category', 'note', 'created_at', 'trip', 'original_amount', 'original_currency'];
  const lines = [header.join(',')];

  for (const e of expenses) {
    lines.push([
      escapeField(e.spent_at),
      escapeField(e.amount.toFixed(2)),
      escapeField(nameById.get(e.category_id) ?? e.category_id),
      escapeField(e.note),
      escapeField(e.created_at),
      escapeField(tripOf(e, trips)?.name ?? null),
      escapeField(e.original_amount ?? null),
      escapeField(e.original_currency ?? null),
    ].join(','));
  }

  return lines.join('\n');
}
