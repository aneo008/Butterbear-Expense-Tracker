// Release-number check, run by CI before every deploy (and on branches).
// The stale-bundle guard (src/lib/staleness.web.ts) only reloads users onto a new
// release when the build number in app.json goes UP, so a release that forgets
// to bump it would leave cached copies running old code. This catches that, plus
// the two changelogs drifting from app.json.
//
// Run: node scripts/release-check.mjs   (from butter/)
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

/** First `version: 'X.Y.Z'` in src/constants/changelog.ts (RELEASES is newest-first). */
export function newestChangelogVersion(changelogTs) {
  const m = changelogTs.match(/version:\s*'(\d+\.\d+\.\d+)'/);
  return m ? m[1] : null;
}

/**
 * @param {{ app: any, newestVersion: string|null, changelogMd: string, live: {build: string, version?: string}|null }} input
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function checkRelease({ app, newestVersion, changelogMd, live }) {
  const errors = [];
  const warnings = [];
  const iosBuild = String(app.ios?.buildNumber ?? '');
  const androidBuild = String(app.android?.versionCode ?? '');

  if (iosBuild !== androidBuild) {
    errors.push(`app.json build numbers differ: ios.buildNumber ${iosBuild} vs android.versionCode ${androidBuild}.`);
  }
  if (newestVersion !== app.version) {
    errors.push(`What's New (src/constants/changelog.ts) leads with ${newestVersion}, but app.json is ${app.version}.`);
  }
  if (!changelogMd.includes('`v' + app.version + '`')) {
    errors.push(`docs/CHANGELOG.md has no \`v${app.version}\` section.`);
  }

  if (!live) {
    warnings.push("Couldn't reach the live site's version.json; skipped the build-number comparison.");
  } else {
    const local = Number(iosBuild);
    const remote = Number(live.build);
    if (local < remote) {
      errors.push(`Build ${local} is lower than the live build ${remote}.`);
    } else if (live.version !== undefined && live.version !== app.version && local <= remote) {
      errors.push(`Version changed (${live.version} → ${app.version}) but the build number is still ${local}; bump it above ${remote}.`);
    }
  }
  return { errors, warnings };
}

/** The live site's version.json, or null on any failure (offline, timeout, 404). */
export async function fetchLive(url, timeoutMs = 5000) {
  try {
    const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    const json = await res.json();
    if (json == null || json.build == null) return null;
    return { build: String(json.build), ...(json.version != null ? { version: String(json.version) } : {}) };
  } catch {
    return null;
  }
}

async function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const app = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).expo;
  const changelogTs = readFileSync(join(root, 'src', 'constants', 'changelog.ts'), 'utf8');
  const changelogMd = readFileSync(join(root, '..', 'docs', 'CHANGELOG.md'), 'utf8');
  const liveUrl = `https://aneo008.github.io${app.experiments?.baseUrl ?? ''}/version.json`;
  const live = await fetchLive(liveUrl);

  const { errors, warnings } = checkRelease({ app, newestVersion: newestChangelogVersion(changelogTs), changelogMd, live });
  for (const w of warnings) console.warn(`⚠ ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`✗ ${e}`);
    process.exit(1);
  }
  console.log(`✓ Release check passed: v${app.version} (build ${app.ios?.buildNumber})` +
    (live ? `; live is build ${live.build}${live.version ? ` (v${live.version})` : ''}.` : '.'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
