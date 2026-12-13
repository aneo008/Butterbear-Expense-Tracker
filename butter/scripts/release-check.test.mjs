import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { checkRelease, newestChangelogVersion } from './release-check.mjs';

const app = () => ({ version: '1.8.0', ios: { buildNumber: '31' }, android: { versionCode: 31 } });
const base = () => ({ app: app(), newestVersion: '1.8.0', changelogMd: '### `v1.8.0` — Trust', live: { build: '30' } });

describe('checkRelease', () => {
  it('passes a consistent release ahead of the live site', () => {
    expect(checkRelease(base()).errors).toEqual([]);
  });
  it('fails when the two build numbers differ', () => {
    const a = app(); a.android.versionCode = 30;
    expect(checkRelease({ ...base(), app: a }).errors).toHaveLength(1);
  });
  it("fails when What's New doesn't lead with this version", () => {
    expect(checkRelease({ ...base(), newestVersion: '1.7.3' }).errors).toHaveLength(1);
  });
  it('fails when CHANGELOG.md has no section for this version', () => {
    expect(checkRelease({ ...base(), changelogMd: '### `v1.7.3`' }).errors).toHaveLength(1);
  });
  it('fails when the version changed but the build did not go up', () => {
    expect(checkRelease({ ...base(), live: { build: '31', version: '1.7.3' } }).errors).toHaveLength(1);
  });
  it('passes a redeploy of the same release', () => {
    expect(checkRelease({ ...base(), live: { build: '31', version: '1.8.0' } }).errors).toEqual([]);
  });
  it('fails when the build number goes backwards', () => {
    const a = { version: '1.8.0', ios: { buildNumber: '29' }, android: { versionCode: 29 } };
    expect(checkRelease({ ...base(), app: a }).errors).toHaveLength(1);
  });
  it('warns but passes when the live site is unreachable', () => {
    const r = checkRelease({ ...base(), live: null });
    expect(r.errors).toEqual([]);
    expect(r.warnings).toHaveLength(1);
  });
});

describe('newestChangelogVersion', () => {
  it("matches app.json's version in the real repo", () => {
    const ts = readFileSync(new URL('../src/constants/changelog.ts', import.meta.url), 'utf8');
    const appJson = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
    expect(newestChangelogVersion(ts)).toBe(appJson.expo.version);
  });
});
