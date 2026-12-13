// v1.8.0: the dev sandbox's restore point (app_meta `dev_backup`) now carries the
// app's settings flags as well as its data, so Exit puts BOTH back. Before this,
// only data was saved — settings changed inside the sandbox leaked out.

export type DevBackup = { data: string; meta: Record<string, string> | null };

const KIND = 'butter-dev-sandbox';

/** `data` is a serialized backup (serializeBackup); `meta` is every settings flag. */
export function packDevBackup(data: string, meta: Record<string, string>): string {
  return JSON.stringify({ kind: KIND, v: 2, data, meta });
}

/**
 * Reads a restore point. One written by v1.7.3 or earlier is a plain serialized
 * backup (data only), so it comes back with `meta: null` — settings stay as they are.
 */
export function unpackDevBackup(raw: string): DevBackup {
  try {
    const p = JSON.parse(raw);
    if (p && p.kind === KIND && typeof p.data === 'string') {
      return { data: p.data, meta: p.meta && typeof p.meta === 'object' ? p.meta : null };
    }
  } catch {
    // not JSON — fall through and let parseBackup report it
  }
  return { data: raw, meta: null };
}
