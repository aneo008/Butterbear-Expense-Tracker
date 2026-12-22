import { describe, it, expect } from 'vitest';
import { compareVersions, releasesSince, allReleases, formatReleaseDate, releaseHeading } from './changelog';
import { RELEASES } from '../constants/changelog';

describe('version comparison', () => {
  it('compares numerically, not as text', () => {
    expect(compareVersions('1.5.10', '1.5.9')).toBeGreaterThan(0);
  });
  it('treats a missing part as 0', () => {
    expect(compareVersions('1.8', '1.8.0')).toBe(0);
  });
  it('lists only releases newer than the floor', () => {
    const versions = releasesSince('1.7.2').map(r => r.version);
    expect(versions).toContain('1.7.3');
    expect(versions).not.toContain('1.7.2');
  });
});

describe('patch notes history', () => {
  it('lists every release, newest first', () => {
    const versions = allReleases().map(r => r.version);
    expect(versions[0]).toBe(RELEASES[0].version); // newest first, whatever the current release is
    expect(versions).toEqual(expect.arrayContaining(['1.9.3', '1.9.2', '1.9.1']));
    expect(releasesSince('1.9.1').map(r => r.version)).toContain('1.9.2');
    expect(versions).toHaveLength(new Set(versions).size);
    expect(versions).toContain('1.4.1');
    const sorted = [...versions].sort((a, b) => compareVersions(b, a));
    expect(versions).toEqual(sorted);
  });
  it('formats a release date as "21 Dec 2026", and nothing when unknown', () => {
    expect(formatReleaseDate('2026-12-21')).toBe('21 Dec 2026');
    expect(formatReleaseDate('2026-01-05')).toBe('5 Jan 2026');
    expect(formatReleaseDate(undefined)).toBeNull();
  });
  it('heads each release with version and date when known', () => {
    expect(releaseHeading({ version: '1.9.0', pass: 'Phase 9', title: 'x', date: '2026-12-21', items: [] })).toBe('v1.9.0 · 21 Dec 2026');
    expect(releaseHeading({ version: '1.4.1', pass: 'Pass A', title: 'x', items: [] })).toBe('v1.4.1');
  });
});
