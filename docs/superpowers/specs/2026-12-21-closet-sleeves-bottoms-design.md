# Closet: item files, sleeves & bottoms — design

Status: draft for approval · 2026-12-21

## Intent

Add new clothes to Butter's store (babydoll tops, a mini skirt, hiking wear) designed in
ChatGPT. Doing that well needs three changes to how clothes are *put on* Butter:

1. **Item files** — each item becomes its own `.svg` file, so ChatGPT's SVG drops straight in
   and any item can be opened in a browser to check it.
2. **Sleeves** — clothes can draw sleeves that follow Butter's arm poses (today they can't; the
   arms are separate layers drawn over the clothes).
3. **A `bottom` slot** — so a top and a skirt can be worn together.

Why: the user wants a growing wardrobe made with an AI design tool, so adding an item must be
cheap, and new garment shapes (sleeves, separates) must look right while Butter waves and hops.

## Research behind it (summary)

Other apps put clothes on characters in four ways: paper-doll layers (one drawing per pose
frame), anchor points (item pinned to a body point), skeletal rigs with combinable skins
(Spine), and runtime-swappable parts (Rive, Lottie). Butter is already a paper doll plus one
anchor (the held item follows `PAW_ANCHOR`). Bitmoji-style separates (top / bottom / one-piece,
where a one-piece blocks the bottom) inform the `bottom` slot.

## Goals

- One SVG file per item, generated into code by a script (same pattern as `gen-roadmap.mjs`).
- All 14 existing items move to files and **look exactly the same**.
- Sleeved items draw a sleeve per arm pose; the sleeve moves with the arm.
- New `bottom` slot; dress and overalls are one-pieces that can't be worn with a bottom.
- 7 new items (below).

## Non-goals (kept for later — see ROADMAP backlog)

Colour variants, collections / set progress, a daily featured item, seasonal items,
moving Butter to a rig (Rive / Spine), a Genshin-style colour-tell reveal for random
rewards (being brainstormed separately).

## Anti-goals (failure even if it "works")

- Any existing item looks different after the move to files.
- A pasted SVG can run script or load anything from the network.
- A user's saved outfit or owned items are lost or changed by the update.
- A sleeve detaches from or lags behind its arm during a wave, hop or lean.

## Approaches considered

| Approach | Trade-off | Chosen? |
|---|---|---|
| **Sleeve frames on the paper doll** — a sleeved item adds one sleeve shape per arm pose | Matches how arms already work; 7 small shapes per sleeved item | ✅ user picked |
| Shoulder caps only — puff drawn on the torso | No new system; sleeve doesn't move with a raised arm | no |
| Rebuild Butter on Rive or Spine | Clothes follow bones for free; full mascot rewrite, unproven with this Expo web build | no (future research) |

| Item storage | Trade-off | Chosen? |
|---|---|---|
| **One `.svg` file per item, all items** | Easy to make and preview; one-time migration of 14 items | ✅ user picked |
| Files for new items only | Two systems for one job | no |
| Keep SVG strings in code | No migration; manual copy from ChatGPT | no |

## Design

### 1. Item file format

Location: `butter/assets/items/<id>.svg`. One file per item. Shop metadata (name, slot, price,
tier, one-piece flag) stays in `src/constants/storeItems.ts`; the file holds only the art.

```svg
<svg viewBox="0 0 240 260" xmlns="http://www.w3.org/2000/svg">
  <g id="front"> … </g>
  <g id="back"> … </g>                      <!-- optional; omitted = hidden from behind -->
  <g id="sleeve-right-rest"> … </g>         <!-- optional sleeve set, all-or-nothing: -->
  <g id="sleeve-right-waveHalf"> … </g>
  <g id="sleeve-right-waveUp"> … </g>
  <g id="sleeve-right-up"> … </g>
  <g id="sleeve-left-rest"> … </g>
  <g id="sleeve-left-up"> … </g>
  <g id="sleeve-right-back"> … </g>
  <g id="sleeve-left-back"> … </g>
</svg>
```

- Drawn on Butter's 240×260 grid. **Held** items are the one exception: drawn centred on (0,0)
  (as today), since they're anchored to the paw at render time; their files use
  `viewBox="-21 -21 42 42"` so they preview correctly in a browser.
- `back` absent → item invisible from behind (matches today's `back: ''` for bow tie, pearls).
  The current rule "front reused as back" (bow, hats) becomes an explicit copy in the file.
- Other `<g>` ids, nested groups and comments inside a group are allowed; an optional
  `<g id="guide">` holding a faint Butter outline for previewing is ignored by the script.

### 2. Generator script

`butter/scripts/gen-items.mjs` reads every file in `assets/items/`, and writes
`src/constants/itemArt.generated.ts`:
`export const ITEM_ART: Record<string, { front: string; back?: string; sleeves?: SleeveSet }>`.

- Committed output, header "AUTO-GENERATED — do not edit"; run in CI before the web export,
  like `gen-roadmap.mjs`.
- **Safety check — fails the script** if a file contains `<script>`, `<image>`,
  `<foreignObject>`, `<use>` pointing outside the file, any `href` to a URL, any `on…=` event
  attribute, `<style>` blocks, or CSS `url(` to an external resource.
- **Shape check — fails** if `front` is missing, a sleeve set is partial, the viewBox isn't
  `0 0 240 260` (or `-21 -21 42 42` for held items), or an id in `storeItems.ts` has no file (and vice versa).
- A test runs the generator in check mode and fails if the committed output is stale.

### 3. Migration of the 14 existing items

Each current fragment string is written out to its file verbatim (pearls: the computed circles
written as literals). Proof of "looks the same": a test that the generated `front` / `back`
for each existing id equals today's string after whitespace normalisation, captured before the
move. The test is deleted only after migration is merged (or kept as a fixture — builder's call).

### 4. Sleeves

- Two new layers in `getLayers` / `Mascot.tsx`: `leftSleeve`, `rightSleeve`, drawn
  **directly on top of their arm**, inside the same lean transform as the arms.
  Layer order (back → front): feet, body, **bottomItem**, bodyItem, leftArm, **leftSleeve**,
  rightArm, **rightSleeve**, held, neckItem, head, headItem, decor.
- Frame choice mirrors `getArm`: right sleeve uses the current arm pose; left sleeve uses `up`
  when pose is `up`, otherwise `rest`; facing back uses `sleeve-*-back`.
- Only the equipped **body** item can have sleeves.
- Store thumbnails for sleeved items include the `rest` sleeves.

### 5. `bottom` slot

- `Slot` gains `'bottom'`. Layer `bottomItem` sits **under** the body garment, so a top's hem
  overlaps the skirt's waistband. Front and back views.
- Items get an optional `onePiece: true` flag — set on **Frilled Dress** and **Denim Overalls**.
- One pure rule function `applyEquip(equipped, item)` used by both the closet's fitting preview
  and saving: equipping a one-piece removes the bottom; equipping a bottom removes a one-piece
  body item. Tops and the apron don't conflict. Unit-tested. The parked native
  `queries.ts` gets the same rule so the two storage paths don't drift.
- Closet gets a "Bottoms" filter/label; thumbnail crop for the bottom slot.
- Storage: `equipped_items` is a free-form JSON map, so a `bottom` key saves, backs up and
  restores with no schema change (checked in `queries.web.ts` and native `queries.ts`, which
  both treat it as an opaque string). The restore path for
  wrong-shaped data (v1.8.0) must still accept the new key — builder to confirm with a test.

### 6. New items

| Item | Slot | Sleeves | Rarity | Price |
|---|---|---|---|---|
| Hiking Bandana | neck | — | Basic | 60 |
| Bucket Hat | head | — | Basic | 85 |
| Mini Skirt (yellow, pleated) | bottom | — | Rare | 200 |
| Trekking Pole | held | — | Rare | 230 |
| Gingham Babydoll (navy, lace hem) | body | yes | Rare | 290 |
| Cloud Babydoll (mist, tiered) | body | yes | Premium | 600 |
| Puffer Vest (forest green) | body | — | Premium | 750 |

Colour and style of the mini skirt and the choice of the four hiking items are Claude's calls,
open to change. Art comes from the user's ChatGPT output, tidied to the file format by Claude.

### 7. "It's yours!" purchase pop-up

After a successful buy, a pop-up celebrates the item (today the confirm sheet just closes).

- Shows the item thumbnail on its rarity tile, the rarity badge, the item name, "It's yours!",
  and two buttons: **Wear it** (equips and saves, applying the one-piece rule) and **Later**.
  (Claude's assumption — the user didn't pick what it shows.)
- The item pops in (scale 50% → 100% with a slight overshoot) after a short glow. Rhythm:
  build-up → impact → reveal → calm.
- **Celebration grows with rarity** (user chose): Basic — pop + soft sparkle + light haptic
  (~0.6 s); Rare — adds a blue glow ring; Premium — adds slow rotating light rays in purple;
  Prestige — gold rays, the existing `ConfettiBurst`, strong haptic, slower reveal (~1.5 s).
- Tapping anywhere jumps to the end state, so frequent buyers never wait. No sound (the app
  plays none today).
- Built as one component modelled on `ChestClaimSheet` (Modal + card), reusing `ConfettiBurst`
  and `lib/haptics`. Animations should be cheap transforms/opacity so they're smooth on web.
- Selling gets no pop-up.

### 8. Release

Normal release flow: version bump, changelog entry, `release-check`, typecheck and tests green.

## Order of work

1. Item files + generator + migrate the 14 items (no visible change) — ship-safe on its own.
2. Sleeve layers (tested with a throwaway sleeved test item).
3. `bottom` slot + one-piece rule.
4. The "It's yours!" purchase pop-up.
5. The 7 new items, from the user's ChatGPT art.
6. Screenshots of every new item on Butter (front, back, waving) for the user to check.

## Left to the builder

XML parsing approach in the script (must handle nested groups), exact thumbnail crop for
bottoms, test file locations, closet label wording.
