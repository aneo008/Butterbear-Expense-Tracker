# Closet: item files, sleeves, bottoms & purchase pop-up — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let Butter's store items live as one SVG file each, add sleeves that follow the arms, a `bottom` slot with one-piece rules, a rarity-scaled "It's yours!" purchase pop-up, then 7 new items.

**Architecture:** A Node generator turns `butter/assets/items/*.svg` into a committed `itemArt.generated.ts` (same pattern as `gen-roadmap.mjs`); `storeItems.ts` keeps shop metadata and reads art from it. `getLayers` gains sleeve and bottom layers; one pure `applyEquip` rule is shared by storage and the closet. The pop-up is a Modal component driven by a pure per-tier spec.

**Tech Stack:** Expo 54 / React Native 0.81 (web-first), react-native-svg `SvgXml`, RN `Animated` (`useNativeDriver: false` on web), Vitest (node env, `.web.ts` resolves first), plain Node ESM scripts.

**Spec:** `docs/superpowers/specs/2026-12-21-closet-sleeves-bottoms-design.md`

## Global Constraints

- Item art grid: `viewBox="0 0 240 260"`; held items `viewBox="-21 -21 42 42"`, drawn centred on (0,0).
- Group ids: `front` (required), `back` (optional), sleeve set all-or-nothing: `sleeve-right-rest`, `sleeve-right-waveHalf`, `sleeve-right-waveUp`, `sleeve-right-up`, `sleeve-left-rest`, `sleeve-left-up`, `sleeve-right-back`, `sleeve-left-back`. `guide` is ignored.
- Forbidden in item files (case-insensitive): `<script`, `<image`, `<foreignObject`, `<style`, any `on…=` attribute, `href`/`xlink:href` not starting with `#`, `url(` not starting with `url(#`.
- Layer order back→front: feet, body, bottomItem, bodyItem, leftArm, leftSleeve, rightArm, rightSleeve, held, neckItem, head, headItem, decor.
- One-piece items: `dress`, `overalls`.
- Existing 14 items must render byte-identical after whitespace normalisation.
- No new runtime dependencies. Web haptics are no-ops (`haptics.web.ts`) — the pop-up must read well with no haptics.
- Before any test run in a fresh container: `cd butter && npm ci`.
- Every release passes `npm run typecheck`, `npm test`, `npm run release-check`.

## Review Focus

1. **A saved or restored outfit naming an item id with no art** (old backup, removed item) → Butter renders without that layer, no crash. Test in Task 3.
2. **Equipping a bottom while a dress is on, and vice versa, in the closet preview *and* on save** → never both worn. Tests in Task 3.
3. **A pasted ChatGPT SVG with mixed-case `<Script>` or `xlink:href="https://…"`** → generator refuses it with the file name. Tests in Task 1.
4. **Buying fails (not enough coins, already owned, double tap)** → no pop-up, coins unchanged. Test in Task 4.
5. **Tapping "Wear it" while another item is only being tried on** → only the bought item is saved; unowned tried items are never persisted. Test in Task 4.

---

### Task 1: Item files + generator + migrate the 14 items

**Files:**
- Create: `butter/scripts/gen-items.mjs`, `butter/scripts/gen-items.test.mjs`
- Create: `butter/assets/items/<id>.svg` × 14 (`bow scarf glasses apron party_hat bowtie doughnut toque sunglasses tiara pearls overalls crown dress`)
- Create (generated, committed): `butter/src/constants/itemArt.generated.ts`
- Create: `butter/src/constants/storeItems.art.test.ts`, `butter/src/constants/__fixtures__/legacyItemArt.json`
- Modify: `butter/src/constants/storeItems.ts`, `.github/workflows/deploy.yml`

**Interfaces:**
- Produces (in `gen-items.mjs`, exported for tests):
  - `parseItemSvg(svgText: string, fileName: string): { viewBox: string, groups: Record<string, string> }` — inner markup of each top-level-or-nested `<g id="…">`, nesting-aware.
  - `validateItemSvg(svgText: string, fileName: string, { held: boolean }): string[]` — list of error messages (empty = ok).
  - `buildItemArt(files: { id: string, text: string, held: boolean }[]): ItemArtMap` (throws with all errors joined).
  - CLI: `node scripts/gen-items.mjs` writes the TS file; `node scripts/gen-items.mjs --check` exits 1 if the committed file differs.
- Produces (in `itemArt.generated.ts`):
  ```ts
  export type SleeveSet = { right: Record<'rest'|'waveHalf'|'waveUp'|'up', string>; left: Record<'rest'|'up', string>; rightBack: string; leftBack: string };
  export type ItemArt = { front: string; back?: string; sleeves?: SleeveSet };
  export const ITEM_ART: Record<string, ItemArt>;
  ```
  The generator needs to know which ids are held: it reads `storeItems.ts` text for `slot: 'held'` per id (regex on `{ id: '<id>', … slot: '<slot>'`), and also cross-checks ids in both directions.

- [ ] **Step 1: Capture the legacy fixture.** With `storeItems.ts` still unchanged, add a throwaway test that writes `{ [id]: { front, back } }` for all `STORE_ITEMS` to `src/constants/__fixtures__/legacyItemArt.json` (back = `item.back` exactly, `undefined` kept as absent). Run `npx vitest run <that file>`, check 14 entries, delete the throwaway test, commit the JSON.
- [ ] **Step 2: Write failing generator tests** in `scripts/gen-items.test.mjs`:
  - `parseItemSvg` returns `front` and `back` groups, keeps a nested `<g>` inside `front` intact, ignores `guide`.
  - `validateItemSvg` errors for each of: missing `front`; wrong viewBox (`0 0 100 100`); held file with `0 0 240 260`; partial sleeve set (only `sleeve-right-rest`) → message names the missing ids; `<Script>`; `<image href="a.png"/>`; `onclick="x"`; `xlink:href="https://x"`; `fill="url(https://x)"`. Each error message includes the file name.
  - `validateItemSvg` accepts `fill="url(#g1)"` and `href="#p"`.
  - `buildItemArt` produces `sleeves.right.waveUp` from `sleeve-right-waveUp`.
- [ ] **Step 3: Run** `npx vitest run scripts/gen-items.test.mjs` → FAIL (module missing).
- [ ] **Step 4: Implement `gen-items.mjs`.** Parse with a small depth-counting scan over `<g`/`</g>` tags (no XML dependency). Output header mirrors `gen-roadmap.mjs` ("AUTO-GENERATED … do not edit by hand"), `JSON.stringify` for strings.
- [ ] **Step 5: Run** the generator tests → PASS.
- [ ] **Step 6: Write the 14 SVG files.** Each = the item's current fragment(s) wrapped in `<g id="front">` / `<g id="back">`; items whose `back` equals `front` today (bow, party_hat, toque, tiara, crown) get an explicit back copy; items with `back: ''` (bowtie, pearls) get **no** back group; items with no `back` key (glasses, sunglasses, doughnut) get no back group. Pearls: write the 13 computed circles as literals. Doughnut uses the held viewBox. Template constants (`FUR`, `LIGHT`, `CHEEK`, `APRON_MINT`…) are substituted with their hex values.
- [ ] **Step 7: Write failing art test** `storeItems.art.test.ts`: for every id in the fixture, `normalise(ITEMS_BY_ID[id].front) === normalise(fixture.front)` and same for `back` (absent ↔ `undefined` or `''` treated equal to today's behaviour via `itemFragment(..., 'back')`), where `normalise = s => s.replace(/\s+/g, ' ').replace(/> </g, '><').trim()`. Also: every `STORE_ITEMS` id has an `ITEM_ART` entry.
- [ ] **Step 8: Run** `node scripts/gen-items.mjs`, switch `storeItems.ts` to take `front`/`back` from `ITEM_ART` (delete the inline art constants; keep `StoreItem.front/back` fields populated from art so callers don't change), run `npx vitest run` → all PASS. If a normalised diff remains, fix the SVG file, not the test.
- [ ] **Step 9: Add CI** step `node scripts/gen-items.mjs --check` before "Export web build" in `deploy.yml`; add `"gen-items": "node scripts/gen-items.mjs"` to `package.json` scripts.
- [ ] **Step 10:** `npm run typecheck && npm test` → green. Commit "Store items as one SVG file each (no visual change)".

### Task 2: Sleeve layers

**Files:**
- Modify: `butter/src/constants/mascotLayers.ts`, `butter/src/components/Mascot.tsx`, `butter/src/constants/storeItems.ts`
- Test: `butter/src/constants/mascotLayers.test.ts` (create)

**Interfaces:**
- Consumes: `SleeveSet`, `ITEM_ART` (Task 1).
- Produces: `StoreItem.sleeves?: SleeveSet`; `MascotLayers.leftSleeve: string`, `MascotLayers.rightSleeve: string`; `export function sleeveFragments(sleeves: SleeveSet | undefined, pose: ArmPose, facing: Facing): { left: string; right: string }`.

- [ ] **Step 1: Failing tests** in `mascotLayers.test.ts` with a fake `SleeveSet` whose strings are `'R-rest'`, `'R-waveUp'`, `'L-rest'`, `'L-up'`, `'R-back'`, `'L-back'`…:
  - `sleeveFragments(s,'waveUp','front')` → `{ right: 'R-waveUp', left: 'L-rest' }`
  - `sleeveFragments(s,'up','front')` → `{ right: 'R-up', left: 'L-up' }`
  - `sleeveFragments(s,'waveHalf','back')` → `{ right: 'R-back', left: 'L-back' }`
  - `sleeveFragments(undefined,'up','front')` → `{ right: '', left: '' }`
  - `getLayers('happy','front','rest','stand',{})` has `leftSleeve`/`rightSleeve` equal to an empty `<svg …></svg>`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `sleeveFragments`; in `getLayers` take the equipped **body** item's `sleeves` and set both new layers (wrapped with `svg()`), for front and back branches. `storeItems.ts` copies `ITEM_ART[id].sleeves` onto items. `itemThumbSvg` appends `sleeves.right.rest + sleeves.left.rest` after `front` when present.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Render** in `Mascot.tsx`: a `<View style={layer}>` + `SvgXml` directly after each arm, keys `ls-${armKey}-${equip.body ?? ''}` / `rs-…`, inside the lean group.
- [ ] **Step 6: Visual check** with a throwaway sleeved SVG (not committed to the catalog): run the web app (`npx expo start --web`), equip it via the dev screen, screenshot rest / wave / celebrate / back. Sleeves stay attached to the arm in every pose. Remove the throwaway.
- [ ] **Step 7:** typecheck + tests green. Commit "Sleeves follow Butter's arm poses".

### Task 3: `bottom` slot + one-piece rule

**Files:**
- Create: `butter/src/lib/equip.ts`, `butter/src/lib/equip.test.ts`
- Modify: `storeItems.ts` (Slot, `onePiece`, `SLOT_THUMB.bottom`), `mascotLayers.ts` (`bottomItem`), `Mascot.tsx`, `src/db/queries.web.ts`, `src/db/queries.ts`, `app/closet.tsx` (`SLOT_LABELS`, `fitItem`), `src/db/queries.web.test.ts`

**Interfaces:**
- Produces: `Slot` includes `'bottom'`; `StoreItem.onePiece?: true`; `export function applyEquip(equipped: EquippedMap, item: Pick<StoreItem,'id'|'slot'|'onePiece'>, byId?: Record<string, StoreItem>): EquippedMap` (pure, returns a new map; `byId` defaults to `ITEMS_BY_ID`); `MascotLayers.bottomItem: string`.

- [ ] **Step 1: Failing tests** `equip.test.ts`:
  - `{body:'dress'}` + mini skirt (bottom) → `{bottom:'<skirt>'}` (dress removed)
  - `{bottom:'<skirt>', body:'<babydoll>'}` + `overalls` → `{body:'overalls'}`
  - `{bottom:'<skirt>'}` + `apron` → `{bottom:'<skirt>', body:'apron'}`
  - `{head:'bow'}` + `crown` → `{head:'crown'}`; input object not mutated.
  Use a local `byId` with a fake bottom item so the test doesn't depend on Task 5.
- [ ] **Step 2: Failing tests** in `queries.web.test.ts`: `equipItem` of a bottom while `dress` is equipped stores no `body`; and an `equipped_items` value of `{"bottom":"gone_item"}` loads and `getLayers` returns an empty `bottomItem` (Review Focus 1).
- [ ] **Step 3: Run** → FAIL.
- [ ] **Step 4: Implement.** `onePiece: true` on `dress`, `overalls`. `SLOT_THUMB.bottom = '48 180 144 144'`. `equipItem(itemId, slot)` in both query files becomes `equipped = applyEquip(equipped, ITEMS_BY_ID[itemId] ?? { id: itemId, slot })`. `getLayers` adds `bottomItem` (front/back). `Mascot.tsx` renders it between body and bodyItem with key `bo-${facing}-${equip.bottom ?? ''}`. Closet: `SLOT_LABELS.bottom = 'Bottoms'`; `fitItem` uses `applyEquip(prev, ITEMS_BY_ID[itemId])`.
- [ ] **Step 5: Run** all tests → PASS. typecheck green.
- [ ] **Step 6:** Commit "Add bottom slot; one-pieces can't be worn with a bottom".

### Task 4: "It's yours!" purchase pop-up

**Files:**
- Create: `butter/src/lib/reveal.ts`, `butter/src/lib/reveal.test.ts`, `butter/src/components/PurchaseRevealSheet.tsx`
- Modify: `butter/app/closet.tsx`

**Interfaces:**
- Consumes: `applyEquip` (Task 3), `ConfettiBurst` (`playKey: number; size?: number`), `TIER_META`, `itemThumbSvg`, `lib/haptics`.
- Produces:
  ```ts
  export type RevealSpec = { durationMs: number; glowRing: boolean; rays: boolean; rayColor: string | null; confetti: boolean; haptic: 'light' | 'medium' | 'success' };
  export function revealSpec(tier: Tier): RevealSpec;
  export function wearBoughtItem(saved: EquippedMap, fitting: EquippedMap, item: StoreItem): { save: EquippedMap; fitting: EquippedMap };
  ```
  `PurchaseRevealSheet` props: `{ item: StoreItem | null; onWear: () => void; onClose: () => void }`.

- [ ] **Step 1: Failing tests** `reveal.test.ts`:
  - `revealSpec('basic')` → `{ durationMs: 600, glowRing: false, rays: false, rayColor: null, confetti: false, haptic: 'light' }`
  - `'rare'` → `glowRing: true`, `rays: false`, `haptic: 'medium'`
  - `'premium'` → `rays: true`, `rayColor: TIER_META.premium.badgeBg`
  - `'prestige'` → `durationMs: 1500`, `rays: true`, `rayColor: TIER_META.prestige.badgeBg`, `confetti: true`, `haptic: 'success'`
  - `wearBoughtItem({head:'bow'}, {head:'bow', body:'dress' /* trying, unowned */}, skirt)` → `save` = `{head:'bow', bottom:skirt.id}`; `fitting` = `{head:'bow', bottom:skirt.id}` (dress dropped by one-piece rule). Review Focus 5.
  - Rare/Premium `durationMs` strictly between 600 and 1500 and increasing.
- [ ] **Step 2: Failing test** in `queries.web.test.ts`: `buyItem` with too few coins returns `false` and coins unchanged; buying an owned item returns `false` (Review Focus 4 — the closet only opens the pop-up when this is `true`).
- [ ] **Step 3: Run** → FAIL. **Step 4: Implement** `reveal.ts` (Rare 900 ms, Premium 1200 ms).
- [ ] **Step 5: Build `PurchaseRevealSheet`** modelled on `ChestClaimSheet` (Modal, overlay, card). Sequence via one `Animated.Value` 0→1 over `durationMs`: glow fades in (0–30%), item scales 0.5→1.08→1 (30–80%), name/badge/"It's yours!"/buttons fade in (80–100%). Rays: an SVG of 12 wedges in `rayColor` behind the tile, rotating slowly (loop). Glow ring: tier `badgeBg` circle at 35% opacity. Confetti: `ConfettiBurst` with `playKey` bumped at impact. Haptic fired at impact. Tapping the card before the end sets the value to 1 (skip). Buttons: **Wear it**, **Later**. All animations `useNativeDriver: Platform.OS !== 'web'`.
- [ ] **Step 6: Wire into closet:** in `runConfirm`, `const ok = buyItem(...)`; only if `ok` set `bought = item`. `onWear`: `const r = wearBoughtItem(equippedItems, fittingEquipped, item); equipLook(r.save); setFittingEquipped(r.fitting); setBought(null)`. `onClose`: `setBought(null)`.
- [ ] **Step 7: Visual check** on web: buy one item of each tier via dev "coins" controls; screenshot each pop-up mid-animation and at rest; confirm skip-on-tap and that a failed buy shows nothing.
- [ ] **Step 8:** typecheck + tests green. Commit "Celebrate purchases with a rarity-scaled pop-up".

### Task 5: The 7 new items (blocked on the user's ChatGPT SVGs)

**Files:**
- Create: `butter/assets/items/{hiking_bandana,bucket_hat,mini_skirt,trekking_pole,babydoll_gingham,babydoll_cloud,puffer_vest}.svg`
- Modify: `storeItems.ts`, regenerate `itemArt.generated.ts`
- Test: `butter/src/constants/storeItems.catalog.test.ts` (create)

**Interfaces:** Consumes everything above. Catalog entries (exact):

| id | name | slot | tier | price | sleeves |
|---|---|---|---|---|---|
| `hiking_bandana` | Hiking Bandana | neck | basic | 60 | — |
| `bucket_hat` | Bucket Hat | head | basic | 85 | — |
| `mini_skirt` | Mini Skirt | bottom | rare | 200 | — |
| `trekking_pole` | Trekking Pole | held | rare | 230 | — |
| `babydoll_gingham` | Gingham Babydoll | body | rare | 290 | yes |
| `babydoll_cloud` | Cloud Babydoll | body | premium | 600 | yes |
| `puffer_vest` | Puffer Vest | body | premium | 750 | — |

- [ ] **Step 1: Failing test** `storeItems.catalog.test.ts`: the table above matches `ITEMS_BY_ID` (name, slot, tier, price); the two babydolls have `sleeves`; the other five don't; `STORE_ITEMS` is sorted by tier then price within its tier groups as today (new items inserted in price order inside their tier block).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Tidy each ChatGPT SVG** into the file format (grid, group ids, flat fills, palette), run `npm run gen-items` until it passes validation. Add catalog rows.
- [ ] **Step 4: Run** all tests → PASS.
- [ ] **Step 5: Screenshots for the user** (web, `deviceScaleFactor: 2`): each new item on Butter front / back / waving; gingham babydoll + mini skirt together; full hiker look; each store thumbnail. Send to the user and **wait for their sign-off** before Task 6.
- [ ] **Step 6:** Commit "Add babydoll tops, mini skirt and hiking set".

### Task 6: Release

**Files:** `butter/app.json`, `butter/src/constants/changelog.ts`, `docs/CHANGELOG.md`, `docs/ROADMAP.md` (+ `node scripts/gen-roadmap.mjs`)

- [ ] **Step 1:** Bump `version` (number confirmed with the user before this task) and both build numbers 31 → 32.
- [ ] **Step 2:** Add the release to `changelog.ts` (newest first) and `docs/CHANGELOG.md`, user-facing wording: new clothes, sleeves that move, mix tops and skirts, purchase celebration.
- [ ] **Step 3:** `npm run typecheck && npm test && npm run release-check` → all green.
- [ ] **Step 4:** Commit "Release vX.Y.Z: new clothes, sleeves, bottoms, purchase pop-up" and push the branch.
