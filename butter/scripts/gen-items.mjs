// Turn the store's item art (assets/items/<id>.svg, one file per item) into a
// bundled TS module, src/constants/itemArt.generated.ts. Metro can't import raw
// .svg text at runtime, so — like gen-roadmap.mjs — we embed it. Idempotent.
//
// Run:   node scripts/gen-items.mjs          (regenerate)
//        node scripts/gen-items.mjs --check  (CI: exit 1 if the committed file is stale)
//
// File format (see docs/superpowers/specs/2026-12-21-closet-sleeves-bottoms-design.md):
//   <svg viewBox="0 0 240 260">            held items: viewBox="-21 -21 42 42"
//     <g id="front">…</g>                    required
//     <g id="back">…</g>                     optional — absent = hidden from behind
//     <g id="sleeve-right-rest">…</g> …      optional sleeve set, all 8 or none
//     <g id="guide">…</g>                    ignored (preview-only Butter outline)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const BODY_VIEWBOX = '0 0 240 260';
const HELD_VIEWBOX = '-21 -21 42 42';
export const SLEEVE_IDS = [
  'sleeve-right-rest', 'sleeve-right-waveHalf', 'sleeve-right-waveUp', 'sleeve-right-up',
  'sleeve-left-rest', 'sleeve-left-up', 'sleeve-right-back', 'sleeve-left-back',
];
const ART_IDS = new Set(['front', 'back', ...SLEEVE_IDS]);

const STATIC_ELEMENTS = new Set([
  'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line',
  'defs', 'use', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask', 'title', 'desc',
]);

function withoutComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, '');
}

/** Inner markup of every known <g id="…">, nesting-aware. */
export function parseItemSvg(svgText, _fileName) {
  svgText = withoutComments(svgText);
  const vb = svgText.match(/<svg\b[^>]*\bviewBox\s*=\s*"([^"]*)"/i);
  const groups = {};
  const tagRe = /<\s*(\/?)\s*g\b([^>]*?)(\/?)>/gi;
  const stack = []; // { id, contentStart }
  let m;
  while ((m = tagRe.exec(svgText))) {
    const [, closing, attrs, selfClose] = m;
    if (closing) {
      const open = stack.pop();
      if (open && open.id) groups[open.id] = svgText.slice(open.contentStart, m.index).trim();
      continue;
    }
    const idm = attrs.match(/\bid\s*=\s*"([^"]*)"/);
    const id = idm && ART_IDS.has(idm[1]) && !stack.some(s => s.id) ? idm[1] : null;
    if (selfClose) { if (id) groups[id] = ''; continue; }
    stack.push({ id, contentStart: tagRe.lastIndex });
  }
  return { viewBox: vb ? vb[1].trim().replace(/\s+/g, ' ') : '', groups };
}

/** Problems with one item file; empty array = fine. */
export function validateItemSvg(svgText, fileName, { held }) {
  const errors = [];
  const say = msg => errors.push(`${fileName}: ${msg}`);
  svgText = withoutComments(svgText);
  for (const [, tag] of svgText.matchAll(/<([^\s/>]+)/g)) {
    if (!STATIC_ELEMENTS.has(tag)) say('unsupported SVG element <' + tag + '>');
  }
  const forbidden = [
    [/\sstyle\s*=/i, 'use individual fill/stroke attributes instead of style'],
    [/[\x26\\]|\/\*/, 'use literal SVG values without entities or CSS escapes/comments'],
    [/\son[a-z]+\s*=/i, 'contains an event attribute (on…=)'],
    // Any quoting (double, single or none): the value must start with #.
    [/\b(?:xlink:)?href\s*=\s*(?:"(?!#)|'(?!#)|[^"'\s#])/i, 'links to something outside the file (href must start with #)'],
    [/url\(\s*['"]?(?!#)/i, 'uses url() pointing outside the file'],
  ];
  for (const [re, msg] of forbidden) if (re.test(svgText)) say(msg);

  const { viewBox, groups } = parseItemSvg(svgText, fileName);
  const want = held ? HELD_VIEWBOX : BODY_VIEWBOX;
  if (viewBox !== want) say(`viewBox is "${viewBox}", expected "${want}"`);
  if (groups.front === undefined) say('has no <g id="front">');
  const present = SLEEVE_IDS.filter(id => groups[id] !== undefined);
  if (present.length && present.length < SLEEVE_IDS.length) {
    say(`has a partial sleeve set; missing ${SLEEVE_IDS.filter(id => groups[id] === undefined).join(', ')}`);
  }
  return errors;
}

/** files: { id, text, held }[] → { [id]: { front, back?, sleeves? } }. Throws listing all errors. */
export function buildItemArt(files) {
  const errors = [];
  const art = {};
  for (const f of files) {
    const e = validateItemSvg(f.text, `${f.id}.svg`, { held: f.held });
    if (e.length) { errors.push(...e); continue; }
    const g = parseItemSvg(f.text, `${f.id}.svg`).groups;
    // Each layer renders as its own SVG. References cannot reach sibling
    // layers or definitions outside the extracted group.
    for (const [layer, fragment] of Object.entries(g)) {
      const ids = new Set(Array.from(fragment.matchAll(/\sid\s*=\s*["']([^"']+)["']/g), match => match[1]));
      const references = fragment.matchAll(/(?:\bhref\s*=\s*["']?|url\(\s*["']?)#([^"'\s)>]+)/gi);
      for (const [, id] of references) {
        if (!ids.has(id)) errors.push(`${f.id}.svg: ${layer} needs a definition for #${id} inside the layer`);
      }
    }
    const entry = { front: g.front };
    if (g.back !== undefined) entry.back = g.back;
    if (g['sleeve-right-rest'] !== undefined) {
      entry.sleeves = {
        right: {
          rest: g['sleeve-right-rest'], waveHalf: g['sleeve-right-waveHalf'],
          waveUp: g['sleeve-right-waveUp'], up: g['sleeve-right-up'],
        },
        left: { rest: g['sleeve-left-rest'], up: g['sleeve-left-up'] },
        rightBack: g['sleeve-right-back'],
        leftBack: g['sleeve-left-back'],
      };
    }
    art[f.id] = entry;
  }
  if (errors.length) throw new Error('Item art problems:\n  ' + errors.join('\n  '));
  return art;
}

/** { id → slot } read from the catalog source text. */
export function catalogSlots(storeItemsTs) {
  const slots = {};
  for (const m of storeItemsTs.matchAll(/\{\s*id:\s*'([^']+)'[^}]*?\bslot:\s*'([a-z]+)'/g)) slots[m[1]] = m[2];
  return slots;
}

const HEADER =
  '// AUTO-GENERATED from assets/items/*.svg by scripts/gen-items.mjs — do not edit by hand.\n' +
  '// Regenerate after changing item art: npm run gen-items\n\n' +
  "export type SleeveSet = {\n" +
  "  right: Record<'rest' | 'waveHalf' | 'waveUp' | 'up', string>;\n" +
  "  left: Record<'rest' | 'up', string>;\n" +
  '  rightBack: string;\n' +
  '  leftBack: string;\n' +
  '};\n' +
  'export type ItemArt = { front: string; back?: string; sleeves?: SleeveSet };\n\n';

export function generate(root) {
  const dir = join(root, 'assets', 'items');
  const slots = catalogSlots(readFileSync(join(root, 'src', 'constants', 'storeItems.ts'), 'utf8'));
  const fileIds = readdirSync(dir).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4)).sort();
  const problems = [];
  for (const id of fileIds) if (!slots[id]) problems.push(`${id}.svg has no entry in storeItems.ts`);
  for (const id of Object.keys(slots)) if (!fileIds.includes(id)) problems.push(`storeItems.ts item "${id}" has no assets/items/${id}.svg`);
  if (problems.length) throw new Error('Item art problems:\n  ' + problems.join('\n  '));
  const art = buildItemArt(fileIds.map(id => ({
    id, text: readFileSync(join(dir, `${id}.svg`), 'utf8'), held: slots[id] === 'held',
  })));
  return HEADER + `export const ITEM_ART: Record<string, ItemArt> = ${JSON.stringify(art, null, 2)};\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const outPath = join(root, 'src', 'constants', 'itemArt.generated.ts');
  let out;
  try { out = generate(root); } catch (e) { console.error('✗ ' + e.message); process.exit(1); }
  if (process.argv.includes('--check')) {
    let current = '';
    try { current = readFileSync(outPath, 'utf8'); } catch { /* missing */ }
    if (current !== out) {
      console.error('✗ src/constants/itemArt.generated.ts is stale — run: npm run gen-items');
      process.exit(1);
    }
    console.log('✓ item art is up to date');
  } else {
    writeFileSync(outPath, out);
    console.log('✓ src/constants/itemArt.generated.ts regenerated from assets/items/');
  }
}
