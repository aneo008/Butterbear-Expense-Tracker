import { describe, it, expect, beforeEach } from 'vitest';
import { installMemoryStorage } from '../test/memoryStorage';
// Vitest resolves '../db/queries' to queries.web.ts too, so both imports share one module.
import { initWebStore } from '../db/queries.web';
import { getMeta, setMeta, getAllExpenses, getSnapshot, insertExpense } from '../db/queries';
import { serializeBackup } from '../lib/backup';
import { packDevBackup, unpackDevBackup } from '../lib/devSandbox';
import { useExpenseStore } from './useExpenseStore';

const store = () => useExpenseStore.getState();
const ids = () => getAllExpenses().map(e => e.id);

beforeEach(() => {
  installMemoryStorage();
  initWebStore();
  useExpenseStore.setState({ devActive: false });
  insertExpense({ id: 'real', amount: 3, category_id: 'food', note: null, spent_at: '2026-12-13' });
  setMeta('last_backup_at', 'X');
  setMeta('coachmark_seen', '1');
});

function sandboxSession() {
  store().enterDevSandbox();
  setMeta('whatsnew_seen_version', '0.0.1');
  store().devResetAll();
  expect(ids()).toEqual([]);
  expect(getMeta('last_backup_at')).toBeNull();
}

function expectRealStateBack() {
  expect(ids()).toEqual(['real']);
  expect(getMeta('last_backup_at')).toBe('X');
  expect(getMeta('coachmark_seen')).toBe('1');
  expect(getMeta('whatsnew_seen_version')).toBeNull();
  expect(getMeta('dev_backup')).toBeNull();
}

describe('dev sandbox', () => {
  it('restores settings as well as data on Exit', () => {
    sandboxSession();
    store().leaveDevSandbox();
    expectRealStateBack();
  });

  it('restores settings as well as data when recovering an orphaned sandbox at startup', () => {
    sandboxSession();
    store().recoverDevOrphan();
    expectRealStateBack();
  });

  it('still recovers a data-only sandbox left open by v1.7.3', () => {
    const legacy = serializeBackup(getSnapshot());
    setMeta('dev_backup', legacy);
    setMeta('last_backup_at', 'Y');
    store().recoverDevOrphan();
    expect(ids()).toEqual(['real']);
    expect(getMeta('last_backup_at')).toBe('Y');
    expect(getMeta('dev_backup')).toBe('');
  });
});

describe('dev backup packing', () => {
  it('round-trips data and settings', () => {
    expect(unpackDevBackup(packDevBackup('d', { a: '1' }))).toEqual({ data: 'd', meta: { a: '1' } });
  });
  it('reads an old data-only backup as data with no settings', () => {
    expect(unpackDevBackup('{"version":1}')).toEqual({ data: '{"version":1}', meta: null });
  });
});
