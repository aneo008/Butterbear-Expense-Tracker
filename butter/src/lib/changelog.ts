import { RELEASES, Release } from '../constants/changelog';

// Helpers for the "What's New" popup. Releases live in constants/changelog.ts
// (newest first); these pick the ones a user hasn't seen yet.

// Compare two SemVer MAJOR.MINOR.PATCH strings. Returns <0 if a<b, 0 if equal,
// >0 if a>b. Missing/garbage parts are treated as 0 so it never throws.
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(n => parseInt(n, 10) || 0);
  const pb = b.split('.').map(n => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

// Releases strictly newer than `floor`, preserving newest-first order. Pass the
// user's last-seen version for normal catch-up, or a phase floor for the one-time
// backfill.
export function releasesSince(floor: string): Release[] {
  return RELEASES.filter(r => compareVersions(r.version, floor) > 0);
}

// v1.9.1: Settings → Patch notes shows every release, newest first.
export function allReleases(): Release[] {
  return [...RELEASES].sort((a, b) => compareVersions(b.version, a.version));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-12-21' → '21 Dec 2026'; null when the release has no recorded date. */
export function formatReleaseDate(iso: string | undefined): string | null {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
  if (!m) return null;
  return `${parseInt(m[3], 10)} ${MONTHS[parseInt(m[2], 10) - 1]} ${m[1]}`;
}

/** 'v1.9.0 · 21 Dec 2026', or just 'v1.4.1' when the date isn't known. */
export function releaseHeading(rel: Release): string {
  const date = formatReleaseDate(rel.date);
  return date ? `v${rel.version} · ${date}` : `v${rel.version}`;
}
