// One "export a JSON backup" routine, shared by Settings and the save-warning
// banner so both produce the same file and both stamp the last-backup date.
import { getSnapshot, setMeta } from '../db/queries';
import { serializeBackup } from './backup';
import { writeAndShare } from './fileio';
import { todayISO } from './date';

export const LAST_BACKUP_KEY = 'last_backup_at';

export async function exportBackupFile(): Promise<void> {
  const stamp = todayISO().replace(/-/g, '');
  await writeAndShare(`butter-backup-${stamp}.json`, serializeBackup(getSnapshot()), 'application/json');
  setMeta(LAST_BACKUP_KEY, new Date().toISOString());
}
