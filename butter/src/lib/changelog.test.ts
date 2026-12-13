import { describe, it, expect } from 'vitest';
import { compareVersions, releasesSince } from './changelog';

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
