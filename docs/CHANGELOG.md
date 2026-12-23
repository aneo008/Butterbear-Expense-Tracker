# Butter — Changelog (shipped)

Everything that has shipped, **newest first**. What is planned next lives in
[`ROADMAP.md`](ROADMAP.md).

- Tags: `✨ New` · `🐛 Fix` · `🔧 Change`.
- The in-app **What's New** popup reads `butter/src/constants/changelog.ts`, a hand-authored,
  user-facing mirror of this file. When a release ships, add it in both places.
- Entries are written as of their release date and are not rewritten afterwards. In particular,
  notes saying something waits for, or should be deleted on, "the native build" predate the
  **2026-11-12 decision to stay web-first** (see ROADMAP → Direction).

---

## Phase 9 — Invest · `v1.9` *(◑ `v1.9.0`–`v1.9.4` shipped; brokers and learn stages to come)*
Learn investing with pretend money earned by logging. Shipped in stages so each one is useful
alone. Design: `docs/superpowers/specs/2026-12-20-v1.9-invest-design.md`.

### `v1.9.4` — Trips, and a heads-up before outfit swaps *(2026-12-23; outside Invest)*
- ✨ **Trips.** Make a trip with a name, dates and a currency. While it is on, new expenses go to
  it; the ✈️ chip on the calculator leaves a single expense out or picks another trip, including
  one still to come (flights booked months ahead). One trip is on at a time.
- ✨ **Spend in the trip's currency.** Type yen, see the SGD as you type. One exchange rate per
  trip, set by the user and addable later. Changing it asks whether to update what's logged.
  `amount` stays SGD everywhere; what was typed is kept in `original_amount`.
- ✨ **Insights → Trip.** Total, daily average over the whole trip, and categories. The year page
  gains "Trips in {year}".
- 🔧 **Months leave trips out** and show a "not counted here" line instead. A year counts each
  whole trip in the year it started. "Biggest expense" is everyday spending only. All rules live
  in `src/lib/tripMath.ts`.
- ✨ **Reminders on launch** to turn a trip on when it starts and to finish it after it ends.
- 🔧 Backups, merge and CSV include trips (three new CSV columns at the end). Backups from before
  `v1.9.4` still load.
- 🔧 **Swap warning in the wardrobe.** A dress or overalls can't be worn with a skirt, and putting
  one on used to take the other off without a word. Fit, Try and "Wear it" now ask first ("this
  will take off your Mini Skirt. Continue?"), in both directions. The apron still goes with a
  skirt. The check (`takenOffBy` in `src/lib/equip.ts`) is derived from the equip rule itself.
- 🔧 One-piece items are tagged **Body + Bottom** instead of Body.
- 🔧 Invest's later stages move up one number: Brokers & trading `v1.9.5`, Learn & FX `v1.9.6`.
- Design: `docs/superpowers/specs/2026-12-23-travel-trips-design.md`.

### `v1.9.3` — Real prices, pretend money *(2026-12-22)*
- ✨ **Watchlist on Invest.** The 14 default tickers (5 ETFs; Tech, Chips, Healthcare,
  Defence) with latest price and day change, grouped with the latest New York
  quote time, with a refresh button. Up moves mint, down moves warm peach.
- ✨ **Stock pages** (`/stock/{ticker}`): plain description, price and change, a chart of daily
  open-to-close bars (mint up, peach down; 1M / 6M / 1Y), open, previous close, day and 52-week
  ranges, and for ETFs what they track and their yearly fee, each with a tap-for-tip.
- 🔧 **Where prices come from.** Prices come from
  the owner's own Google Sheet (`docs/google-sheet/`): a History tab (one year, then a daily
  Apps Script row per ticker) and a Today tab of `GOOGLEFINANCE` quotes, both published as CSV.
  The app reads them (`src/lib/priceLoader.ts`) and keeps the last good copy on the device in
  `butter.prices.v1`, outside the database and backups, so it still shows prices offline.
  Research: `docs/superpowers/research/2026-12-21-v1.9.3-data-and-fees.md`.
- ✨ **Stage-2 tour cards** (shown once to existing users) and four lessons: What is a stock?,
  What is an ETF?, Reading a stock page, Dividends, quoting MoneySense.
- ETF fees come from Vanguard and iShares. Stock pages show each quote's own timestamp
  and flag saved prices if a refresh fails. Incomplete refreshes preserve the last good data.

### `v1.9.2` — Butter’s wardrobe *(2026-12-22)*
- ✨ **Seven new items** in Shop → Wardrobe. Try the Gingham and Cloud Babydolls, Mini Skirt,
  Hiking Bandana, Bucket Hat, Puffer Vest and Trekking Pole.
- ✨ **Mix tops and bottoms.** Sleeves follow Butter’s arms. Putting on a skirt takes off a
  dress or overalls, and putting on either one-piece takes off the skirt.
- ✨ **Purchase celebrations** grow with rarity. Tap to skip, then choose Wear it or Later.

### `v1.9.1` — Patch notes, any time *(2026-12-21)*
- ✨ **Settings → Patch notes.** A new row under Help opens every release's notes, newest first,
  each headed with its version and date ("v1.9.0 · 21 Dec 2026"); scroll for older ones. Before
  this, notes appeared once in the What's New popup and couldn't be reopened. It reuses
  `WhatsNewSheet` (new `showAll` mode, `allReleases()` / `releaseHeading()` in
  `src/lib/changelog.ts`); the launch popup is unchanged apart from also showing dates.
  v1.4.1–v1.4.5 have no recorded date, so they show the version only.
- 🔧 Invest's later stages move up one number: Prices `v1.9.2`, Brokers & trading `v1.9.3`,
  Learn & FX `v1.9.4`.

### `v1.9.0` — Meet the bunnies *(2026-12-21)*
- ✨ **The Shop's Invest card is open.** It leads to a new `/invest` wallet screen (a stack
  route, not a 5th tab).
- ✨ **Two pretend currencies.** SBD (Strawberry Dollar, a pink bunny) stands in for the
  Singapore dollar; OSD (Osaka Dollar, a yellow bunny) stands in for the US dollar and arrives
  with brokers. Tap any bunny badge to see what it stands for (`CurrencySheet`).
- ✨ **Coins ↔ SBD at 1 coin = 100 SBD.** Converting in is uncapped. Taking coins back is never
  capped up to what you put in (coins in − coins out); only profit on top is capped at 200
  coins a week (Mon–Sun). The rules live in one pure module,
  `src/lib/investMath.ts`.
- ✨ **Invest tour and Learn shelf.** A replayable tour (the `?` button) and four lesson decks —
  Money in Invest, Investing vs saving, Before you invest, Only invest what you can leave alone —
  each paying +10 coins the first time it's finished. The "leave it alone" deck also shows once, the first
  time you convert coins in.
- 🔧 **Storage.** The wallet is one JSON string, `game_state.invest_state`, beside `coins`, so a
  conversion is a single write and backups / restore carry it with no format change (backup
  version stays 1; older backups restore as an empty wallet). Native gains the column and the
  same queries.
- ✨ **Coins in Invest stay visible.** Settings and the 🪙 coin sheet show an "Invest wallet"
  block (🍓 SBD balance, 🐙 OSD balance) once you've converted, so a lower coin balance
  doesn't look like lost coins.
- 🔎 Lesson cards checked word for word against MoneySense and Investor.gov (2026-12-20) and
  reworded to stay inside what each page says.
- 🎨 Bunny art drawn as SVG from reference images (`design/bunnies-*-reference.png`).

---

## Phase 8 — Trust & durability · `v1.8` *(◑ Now list shipped in `v1.8.0`; Next list open)*
Butter is web-first (decided 2026-11-12), and all three past data-loss incidents came from how the
web build saves and loads. This release closes the two remaining silent paths and puts a gate in
front of every deploy. Design: `docs/superpowers/specs/2026-12-13-v1.8-trust-design.md`.

### `v1.8.0` — Your data, safer *(2026-12-13)*
- 🐛 **A failed save is no longer silent, and no longer loses work.** `persist()` used to swallow
  `localStorage` errors (storage full or blocked) and carry on from memory — and because every
  change first re-read the older saved copy (`resync()`), each new change also dropped the
  unsaved ones before it. Now `resync()` skips that re-read while saves are failing, so unsaved
  changes stay in memory, appear in an exported backup, and are all written once storage
  recovers. It also tracks save health (`getSaveHealthy` / `onSaveHealthChange`), and a
  pinned **`SaveWarningBanner`** says so with an **Export a backup** button; it clears itself after
  the next good save and never re-announces while failures repeat.
- 🐛 **A browser that blocks storage no longer stops the app starting.** Touching
  `localStorage` is now guarded; Butter runs in memory with the banner showing. If stored data
  can't even be read, that session never writes, so it can't overwrite data it never saw.
- 🐛 **Unreadable saved data is never overwritten without asking.** `initWebStore()` used to
  replace data it couldn't parse with an empty database and save it. Now anything that isn't a
  Butter database (bad JSON, or JSON that isn't an object) is held untouched, every write is
  blocked — including the startup chest backfill — and a **recovery screen** offers *Download
  it*, *Restore a backup* or *Start fresh* (with confirmation). The same applies to an object
  whose known fields have the wrong shape (e.g. `expenses` not a list) or a row that can't be
  loaded — previously a blank screen that never went away. `resync()` applies the same rule
  mid-session.
- 🐛 **Note field padding** on Add Expense — the text no longer sits flush against the edge
  (from the unreleased `v1.7.4` branch, folded in).
- 🔧 **Dev sandbox restores settings too.** The restore point now carries every `app_meta` flag
  alongside the data (`src/lib/devSandbox.ts`), so a wipe inside the sandbox no longer leaves the
  last-backup date, tutorial and What's New markers cleared after Exit. A data-only restore point
  from `v1.7.3` still restores its data.
- 🔧 **Tests and a CI gate.** Vitest with 71 tests over the pure logic (streak, dates, backup
  parsing, income and set-aside maths, year summary, calculator, version comparison) and the web
  data layer, run against an in-memory `localStorage`. The calculator maths moved to
  `src/lib/calc.ts`. `deploy.yml` now runs typecheck → tests → release check before exporting;
  a new `ci.yml` runs the same on every other branch and on pull requests.
- 🔧 **Release check** (`scripts/release-check.mjs`): fails CI if the two build numbers differ, if
  What's New or this file doesn't lead with `app.json`'s version, or if the version changed
  without the build number rising above the live site's. Warns and passes if the live site can't
  be reached. `version.json` now carries `version` as well as `build`.
- 🔧 Fixed the only TypeScript error (`app/closet.tsx`, `userSelect` on a `Pressable` style).
- Verified: 71/71 tests; typecheck clean; in a real browser at 390px against the built site —
  banner appears, exports and clears; recovery screen leaves storage untouched, downloads the raw
  text, Cancel/confirm on Start fresh, restore from a good file and a rejected bad file; sandbox
  Exit restores every setting; closet long-press selects no text; note field padding 12px; the
  stale-bundle guard does exactly one reload for a newer build and none otherwise.

## Phase 7 — Due-date visibility, onboarding & interactive rewards · `v1.7` *(✅ complete, `v1.7.0`–`v1.7.3`)*
Three things surfaced from daily phone use: "Due soon" showed only the next five payments with
no way to see the rest or what had already gone by; new users got a single coachmark and had to
discover everything else themselves; and milestone streak gifts were credited silently, so a
reset streak left no trace of what had been earned.

**Scope fence:** real **phone notifications stay OUT of the web build** and remain under the
native milestone. GitHub Pages serves this SPA with no service worker and no backend, so push
would mean throwaway infrastructure that native retires. `duePaymentsWithin()` is written pure
precisely so native scheduling imports it unchanged.

### `v1.7.3` — Backfill claims that predate the ledger *(closes Phase 7)*
- 🐛 **Old milestones now count as claimed.** `claimed_chests` only exists since `v1.5.3`, so a
  milestone passed before then was paid but never recorded — under `v1.7.2` that would surface as
  a fresh "Claim your gift" on a rebuilt streak, the very repeat-reward this phase set out to
  stop. A one-time backfill marks every milestone `<= longest_streak` as claimed (reaching that
  streak proves the lower ones were passed and paid). Gated on `app_meta.chest_backfill_v1`, pays
  no coins, never touches `pending_chests`, and runs after `recoverDevOrphan()` so it can only
  ever write to real data. The pure `backfilledClaims()` helper is shared by both query layers.
- Verified on a simulated pre-ledger profile (`longest_streak` 30, empty ledger): backfills to
  `[3,7,14,30]` with coins untouched, rebuilding to day 3 no longer offers a gift, the flag makes
  it idempotent across launches, and a genuinely new milestone (day 50) still pends normally.

### `v1.7.2` — Claimable streak gifts
- 🔧 **Milestone chests are now claimed, not credited.** Reaching a milestone parks the chest in
  a new `game_state.pending_chests` ledger (SQLite `ALTER TABLE` on native, defaulted field on
  web); the coins land only when the user taps **Claim**. Dismissing with "Later" keeps it
  pending — a 🎁 badge on the 🔥 chip and a Claim button in the streak sheet mean it can't be
  lost. `claimChest()` refuses a day that isn't pending, so double-taps and stale UI can never
  double-pay.
- ✨ **The streak ladder now shows chest state**: claimed tiers read `🎁 ✓`, a waiting one shows
  an inline **Claim 🎁** button, unreached ones show their value as before. This is what makes a
  broken streak legible — you can see what you already earned instead of a bare number.
- Chests remain **once-ever** (unchanged since `v1.5.3`'s `claimed_chests` ledger): re-reaching
  a milestone after a reset awards nothing and shows no popup — verified end-to-end.
- Backups: the new field rides inside `game_state`. Old backups (and old stored web data) lacking
  it default to `[]` on both platforms — verified by loading a pre-`v1.7.2` record.

### `v1.7.1` — Guided tour for new users
- ✨ **A 7-card guided tour on first launch**, replacing the single "Hi, I'm Butter!" coachmark
  (now deleted): logging → streaks & coins → shop & closet → insights → money → due dates →
  backups. Progress dots, Back/Next, and an explicit **Skip**; the overlay is deliberately NOT
  tap-to-dismiss so a stray tap can't end the tour.
- ✨ **Replayable any time from Settings → Replay tutorial.**
- Gating reuses the existing `coachmark_seen` flag, so **existing installs see nothing** and no
  migration is needed. The tour leads the launch-popup sequence: tutorial → What's New → due
  reminder.

### `v1.7.0` — Due-date calendar & launch reminder
- ✨ **A full due-date calendar behind "Due soon".** The card keeps its five-row preview; its
  header now opens `DueCalendarSheet` — every recurring payment grouped by month, three months
  back through twelve forward (twelve guarantees each yearly payment appears exactly once).
  Past months grey out entirely and, in the current month, so does anything dated before today.
  "Past" is **time-based**: the app records when a payment recurs, never whether it was paid.
  Yearly rows show their **full** amount in their due month — this is a payment calendar, not
  the ÷12 display equivalent.
- ✨ **A launch reminder for payments due within 3 days**, at most once per calendar day
  (`app_meta.due_reminder_last_shown`). It joins a new launch-popup sequence: each popup calls
  `onSettled` when it's done, so What's New and the reminder never stack.
- 🐛 **Fix: "Due soon" showed `SGD 0.00` for percentage set-asides.** The preview resolved every
  row through the fixed-amount path, which is 0 for percent rows — the same class of bug as the
  percent+yearly one fixed in `v1.6.5`, and newly obvious next to the calendar's correct figure.
- New pure helpers in `allocationMath.ts`: `dueDateInMonth()` (a payment's date in any given
  month, not anchored to today) and `duePaymentsWithin()` (the shared reminder selection logic),
  plus `addMonths()` in `date.ts`.

## Phase 6 — Analytics & income UX · `v1.6` *(✅ complete, `v1.6.0`–`v1.6.5`)*
Two things surfaced from real daily phone usage: the Money screen couldn't show a past month
(tapping March's Insights budget card silently opened today's Money instead), and there was no
way to see spending/income patterns across a whole year. Analytics is read-side — it needs zero
schema change and serves the "go-to finance app" goal without reopening the Money data model.

**Scope fence:** `allocation_history` (the `v1.5.9` record-only ledger) stays OUT of all
analytics computation, per the standing fence — year set-aside totals are computed live via
`monthCommitment`, same as everywhere else.

### `v1.6.5` — Effective-dated amounts & percentages for recurring set-asides
- ✨ **A recurring set-aside's amount (or percentage) now has a date it starts from.** Editing
  a premium from $100 to $120 used to rewrite EVERY month, past and future — the same problem
  income had before `salary_history`, now fixed the same way, per-payment. The edit sheet gains
  an **"Apply change"** scope: **"From a month on"** (the default — writes an
  `allocation_amount_history` row `{allocation_id, from_month, amount|percent}`; past months
  keep the value that was true then) vs **"Always"** (the old fully-retroactive behavior, for
  fixing typos). Works for **both fixed amounts and percentages** (a tithe going 10%→12% had
  the identical problem, user-requested during planning). A new **"Amount history"** section in
  the edit sheet lists every recorded change, deletable. The existing v1.5.9 "Recorded history"
  (note-only, never feeds math) stays untouched alongside it — explicitly reconfirmed with the
  user this session; the two ledgers serve different purposes.
- 🔧 **Resolution mirrors `salary_history`:** most recent `from_month <= M` wins, falling back
  to the allocation's own value; per-mode isolation (amount-rows are invisible to the percent
  resolver and vice versa, so history from a previous Fixed/Percentage mode lies dormant —
  hidden, never deleted — and a **save-time warning** fires when a mode switch would hide
  recorded changes, with the count and "reappear the moment you switch back" spelled out; no
  warning when there's nothing to hide). Fixed-vs-percent MODE stays structural, not dated.
  New table cascades on allocation delete, merges by `(allocation_id, from_month)` with the
  parent-must-exist guard, validates in `parseBackup`, and follows the spread-first
  `initWebStore` + `resync()` patterns from day one. Threaded everywhere costs are computed:
  Money (rows, group subtotals, Due-soon — which now shows the amount effective in the month a
  payment actually falls due), Insights budget card, and the year dashboard's per-month loop.
  Verified via a 19-check math harness + a 4-check backup round-trip harness + live at phone
  width (fixed + percent flows, both scopes, cancel/confirm on the mode-switch warning,
  dormant-history resurfacing, cascade delete).
- 🐛 **Three bundled fixes** from a user-requested sanity sweep of the same code:
  1. **Group subtotals counted info-only payments** — a group's "≈ $X/mo" footer contradicted
     the Set-aside figure (which correctly skips them) whenever the group held an info-only row
     (the user's 9 insurance policies are ALL info-only, so this was visible daily).
  2. **The Fixed⇄Percentage toggle kept the stale input value** — editing a 10% row, switching
     to Fixed and saving silently produced a $10 fixed amount. The field now clears on a real
     mode switch.
  3. **Percent-mode + yearly-cycle rows computed $0** — `monthCommitment`'s yearly branch read
     `amount` raw (hardcoded 0 for percent rows) and never checked `percent`. Not reachable via
     the UI (which forces monthly for percent rows) but reachable via backup restore; fixed by
     routing the yearly branch through the same dispatcher as everything else.

### `v1.6.4` — Fix: stale-cached-bundle guard *(third data-safety fix, shipped after Phase 6 closed)*
- 🐛 **A third real data-loss report, different root cause from the first two.** A user's two
  exports 9.5 hours apart showed a successful restore (`salary_history: 24`, `income_events: 4`)
  fully wiped back to `0` — while `allocations` stayed intact the whole time, the same
  fingerprint as before. But this time they confirmed no second instance was open (ruling out
  the `v1.6.1` two-tab race) and reported the decisive clue: **"app opened with build 13, but
  updated after i reopen."** Build 13 = `v1.5.3`, from months before `salary_history`/
  `income_events` even existed (`v1.5.4`). Root cause: the app is a static SPA on GitHub Pages
  with `index.html` at a fixed URL and **zero cache-control or service-worker layer anywhere in
  the stack** (confirmed — no `_headers` file, GitHub Pages doesn't support one; no service
  worker exists in this project at all). A mobile/installed-PWA browser can serve a months-stale
  cached `index.html` — pointing at an equally ancient, already-superseded JS bundle — on cold
  start, until some later revalidation catches up. Build 13's `initWebStore()` doesn't know
  fields added after it was built exist, so it silently drops them on its next `persist()`. The
  `v1.5.10` fix is powerless here: build 13 is a frozen, already-downloaded artifact that simply
  doesn't contain it — no code shipped today can retroactively patch a bundle that already ran.
- 🔧 **Fix:** `reloadIfStale()` (`src/lib/staleness.web.ts`) runs before `initDatabase()` on
  every web load — fetches a small `version.json` (written at build time by
  `scripts/inject-web-head.mjs`) with a cache-busting query param + `cache: 'no-store'`, and if
  it reports a newer build than the one actually running, forces a fresh reload via
  `location.replace()` (preserving the current path) **before any code can touch
  `localStorage`**. A `sessionStorage` flag caps this to one automatic retry per session so a
  persistently-stale edge case can't trap the user in a reload loop. Best-effort only — any
  fetch failure (offline, timeout, 404) falls through to proceeding normally, so this can never
  break the app's existing offline usability. Verified live against the real built `dist/`
  output served at the production base path: happy path (no visible delay), a simulated newer
  build (exactly one cache-busted reload, confirmed via network log), the loop guard (a second
  detection in the same session logs a warning instead of looping), and a 404'd `version.json`
  (app still loads normally).
- ⚠️ **This is a web-only workaround for GitHub Pages' lack of cache-control, not a permanent
  architecture piece.** Native has no static-HTML-caching concept at all — updates replace the
  installed binary wholesale via the App/Play Store — so this problem structurally cannot occur
  there. Flagged in Strategic priorities for deletion (`staleness.ts`/`staleness.web.ts`, the
  `version.json` step, and the `_layout.tsx` call site) the day native ships.
- 🔧 **Update 2026-11-12:** web is now the long-term platform (see ROADMAP → Direction), so this
  guard is a permanent part of the web build, not a temporary workaround. It is not scheduled
  for deletion.

### `v1.6.3` — Fix: unbounded salary-history list *(shipped after Phase 6 closed)*
- 🐛 A user who imported a real 24-entry `salary_history` (spanning two years of raises) found
  the Money screen's Income card rendering **every single row inline**, unbounded — the card
  stretched to 24+ lines, each with a delete icon, pushing the rest of the page far below the
  fold. `salaryHistory.map(...)` had no cap, unlike the sibling "Bonuses & extra income" and
  "One-off set-asides" sections on the same screen, which already solved this exact problem
  (`v1.5.8`) with a "View past (N) ›" link to `app/money-history.tsx`.
- 🔧 **Fix:** the Income card now shows only the salary entry actually **in effect right now**
  (derived the same way the card's own "Base SGD X" figure is — the most recent entry whose
  `from_month` has arrived, not just the last array index, so a future-scheduled raise can't be
  mistaken for "current"), plus a "View past (N) ›" link for everything else. `money-history.tsx`
  gained a third section, "Past salary changes," styled consistently with its existing two
  sections; salary rows there are delete-only (no edit sheet exists for `salary_history` rows —
  only add/delete, unchanged from before). Verified live with the user's real 24-row shape,
  the 0/1-row edge case (link correctly absent), and a future-dated row (correctly excluded
  from "active" without vanishing).

### `v1.6.2` — Yearly analytics dashboard
- ✨ **Month ⇄ Year toggle on Insights.** Year mode reuses the same visual language as month
  mode: a **year budget card** (Income · Set aside · Spendable / Spent / Remaining / savings
  rate, with a "Jan–Jul 2026 so far" footnote for the current year), **income-by-month** and
  **spending-by-month** trend charts (tap a bar to jump straight to that month in Month mode),
  a **category donut** for the whole year with each legend row showing an avg SGD/mo line
  (legend rows are display-only in year mode — the category drill-down screen stays a
  month-mode feature), a **Highlights card** (biggest/lightest month, top category, single
  biggest expense, bonuses, one-offs, recurring/yearly/one-off set-aside split), and a
  **"Compared to last year" card** (which categories moved up/down as a % of spend,
  overspent-months count, committed-vs-free trend from the year's first to latest month, bonus
  dependency %) — hidden when the prior year has no actual recorded data.
- 🔧 **Elapsed-months rule:** the current year's totals only aggregate January through the
  current month — no projecting unset future income/set-asides. Past years always use all 12.
  Trend *charts* still show the full Jan–Dec axis (future months simply read 0), matching the
  existing 12-month spending trend's visual language.
- 🔧 New pure lib `src/lib/yearMath.ts` (`yearSummary`, no RN imports, unit-tested via a
  headless harness covering the elapsed-months rule, income precedence, percentage set-asides
  reacting to a bonus month, the commitment split summing to `setAside`, and an empty year
  producing zeros without a divide-by-zero). New queries `getYearBreakdown(year)` and
  `getTopExpense(start, end)` (native + web, mirroring the existing month-query patterns).
- 🔧 Year chips (newest first) span from the earliest **recorded** year — expenses, salary
  changes, overrides, bonuses, or one-offs — through the current year. The "Compared to last
  year" card deliberately gates on that same recorded-year list rather than "does prior-year
  income exist" alone, since a base salary set with "Always" scope applies retroactively
  forever and would otherwise make every prior year look like it has data.

### `v1.6.1` — Data-safety: stop two open tabs from clobbering each other
- 🐛 **Root cause of a real data-loss report (2026-07-13):** a July income entry (and,
  separately and earlier, a set of recurring payments) went missing after being added — not
  because of stale cached code (the `v1.5.10` bug), but because **two instances of the app were
  open at once** (a home-screen PWA + a separate browser tab, or multiple tabs), each holding
  its own in-memory copy of the data from whenever it last loaded. Every mutation blindly wrote
  its *entire* in-memory copy back over `localStorage` — so if instance A added an entry, then
  instance B (never reloaded, still holding an older snapshot) saved *anything* afterward, even
  something unrelated, B's stale copy silently overwrote A's newer one, erasing the addition.
- 🔧 **Fix:** every data-changing function in the web data layer now re-reads the latest saved
  state from `localStorage` immediately before applying its change (`resync()` in
  `queries.web.ts`), so a change always builds on the freshest known state instead of a
  possibly-stale in-memory copy. Verified with two real browser tabs: tab A adds a bonus, tab B
  (loaded before A's write, never reloaded) then adds an unrelated one-off — both survive.
- ⚠️ **Practical takeaway:** avoid keeping the app open in two places at once when possible
  (e.g. close the browser tab once the home-screen app is set up) — this fix closes the silent
  data-loss risk, but the underlying "last save wins" model still means truly simultaneous edits
  in two places can overwrite each other's *other* fields (e.g. two coin-earning taps at the
  exact same instant). Additive lists (expenses, income, recurring payments) are now safe;
  scalar counters (coins, streak) are not specifically hardened here.

### `v1.6.0` — Month-aware Money screen
- 🐛 **Fixed:** tapping an old month's card on Insights (budget card, or the "set your income"
  empty state) now opens **that month** on Money, not always today's. `insights.tsx` passes
  `?month=` on both navigation calls; `money.tsx` reads it via `useLocalSearchParams`.
- ✨ **Viewing a past month:** a **"Viewing ⟨Month⟩"** banner appears with a **"Back to this
  month ›"** link. The income card shows that month's figure and base+bonus breakdown; bonuses
  and one-offs are scoped to exactly that month (no "View past" links — you're already looking
  at the past); **Due soon is hidden** (due dates are forward-looking from today, meaningless
  when looking backward). Recurring payments (config, not per-month records) always show.
- 🔧 Adding a bonus or one-off while viewing a past month now **presets that month** in the
  add sheet instead of defaulting to today (`presetMonth` added to `IncomeEventSheet` and
  `AllocationEditSheet`, mirroring the existing `presetKind`/`presetGroupId` pattern). Viewing
  the current month is unchanged from pre-`v1.6.0` behavior.

## Phase 5 — Budget & Money · `v1.5` *(✅ complete, `v1.5.0`–`v1.5.10`)*
Give the expense numbers context: how much came in, how much is already spoken for, and
what's left to actually spend.

### `v1.5.10` — Data-safety: stop stale sessions from erasing new fields
- 🐛 **Root cause of a real data-loss incident (2026-07-13):** `initWebStore()` rebuilt its
  in-memory store as an explicit field list on every load. If a browser tab/PWA process is kept
  alive across many app updates without a full close+reopen (very plausible — the manifest sets
  `display: "standalone"`, and standalone PWAs on Android keep their JS process alive across
  app-switches, only fetching fresh code on a true relaunch), that stale code's `initWebStore()`
  simply doesn't know newer top-level fields (e.g. `allocations`) exist — so it never copies
  them into memory. The **next mutation of any kind** (adding an expense, tapping Butter —
  anything that calls `persist()`) then writes that incomplete object straight back over
  localStorage, silently and permanently erasing every field the stale code didn't recognize.
  Confirmed via a user's export: its shape was a byte-for-byte match for `serializeBackup()`
  from *before Phase 5a ever shipped* (missing `allocations`/`allocation_groups`/`salary_history`/
  `income_events`/`income_overrides`/`allocation_history` entirely), while `game_state`'s
  `claimed_chests` (a *later* field) survived — because `game_state` merges via a nested spread,
  proving newer code HAD run against that same storage at some point before reverting to stale.
- 🔧 **Fix:** `initWebStore()` now spreads `parsed` as the base of the reconstructed store
  *before* applying the explicit per-field defaults/normalization — so any field the running
  code doesn't recognize (past OR future) rides through untouched instead of being dropped.
  Old code still can't *use* a field it doesn't know about, but it can no longer *destroy* it.
  **This class of bug can recur for any future top-level field** unless every new field is added
  the same way (spread-first, not a hand-written literal) — keep this pattern.
- ⚠️ **This fix is forward-only** — it doesn't recover data already erased by a stale session
  before the device updates. If it happens again: ask for an earlier JSON export if one exists;
  otherwise the data likely needs re-entering. Advise users with the app "Added to Home Screen"
  to fully close (not just background) and relaunch periodically so they don't run stale code
  for extended stretches.

### `v1.5.9` — Recorded history for set-asides
- ✨ A recurring set-aside (e.g. Tithe) can now keep a **per-month recorded history** — log
  what you actually gave in a past month, browsable/deletable from the payment's edit sheet
  ("Recorded history" section, shown once the payment exists).
- 🔧 **Deliberately record-only**: `allocation_history {id, allocation_id, month, amount}` does
  **not** feed `monthCommitment`/`budgetSummary`/Insights — today's amount or percentage still
  drives Spendable for every month, past or present. This is a scoped, conscious exception to
  "allocations are config, not records" (see scope fences below) — it's a stored fact, not a
  computed input, by explicit user decision (exact historical accuracy wasn't worth the
  complexity of teaching the budget math to prefer locked-in past values over live config).
  Cascade-deletes with its parent allocation (no orphaned history with nothing to attach to).
  Merge matches by **(allocation_id, month)** — requires the allocation to already exist
  locally (matches by real ID, not label — consistent with everywhere else merge is id-based).

### `v1.5.8` — Past income & one-offs page
- 🔧 Bonuses and one-off set-asides accumulate, so the Money page now lists only **this month +
  upcoming**; past ones (month < current) move to a dedicated **`app/money-history.tsx`** pushed
  page reached via **"View past (N) ›"** links. Tap any there to edit/delete via the same sheets.
  Recurring payments stay on Money (they're config, don't pile up).

### `v1.5.7` — Percentage set-asides
- ✨ A recurring set-aside can be a **percentage of income** (tithe, giving to parents) instead
  of a fixed amount — per set-aside you pick **% of total income (incl. bonuses)** or **% of
  salary only**, and the deducted amount recomputes each month (so a bonus month tithes more,
  but salary-only deductions don't). Rows show "10% · ≈ SGD X this month".
- 🔧 Additive `allocations.percent` + `percent_incl_bonus`; `monthCommitment`/`budgetSummary`
  now take the month's income split; pure `allocationAmountForMonth` resolves a row's cost.

### `v1.5.6` — Per-month income override
- ✨ **Key in any single month's income** ("This month only") without touching later months —
  the missing primitive over v1.5.4's effective-from salary (which always carried forward). The
  income editor is now a proper sheet: amount + which-month + scope (**This month only** →
  override · **From this month on** → salary change · **Always** → base). Overrides show in the
  income card's history list, deletable.
- 🔧 New `income_overrides` table (additive; upsert one per month; in backup/restore, merges by
  month). Income precedence: **override > salary(from) > base**, + bonuses. Pure math
  `baseIncomeForMonth`/`incomeForMonth` in `src/lib/incomeMath.ts`.

### `v1.5.5` — Fix: editors on phone-sized screens
- 🐛 The payment/income/group editor sheets were unusable on real phones: content overflowed
  below the card (no clipping) and couldn't scroll, so bottom fields and buttons were
  unreachable. Cause: the ScrollView sat inside an unbounded `KeyboardAvoidingView` wrapper,
  so the card's `maxHeight` never constrained it. Fix: WhatsNewSheet pattern — pinned title,
  ScrollView as a direct flex child (`flexShrink`), **Save/Delete/Cancel pinned below the
  scroll area** (always reachable), `overflow: hidden` on the card, KAV moved to the overlay
  level (iOS-only behavior). *Lesson: verify sheets at a phone-sized viewport, not just desktop.*

### `v1.5.4` — Per-month income (salary history + bonuses)
- ✨ **Income is per-month now.** Salary changes are **effective-from** ("6000 from Aug '26"):
  past months keep the salary that was true then, so historical Spendable and savings rates
  stay honest. The Money card shows this month's income with its salary+bonus breakdown and a
  small salary-history list; the Insights budget card follows the selected month.
- ✨ **Bonuses & extra income:** month-tagged entries (bonus, 13th month, freelance) counted
  only in their month.
- 🔧 **Merge now includes income history** — bonuses merge by id, salary changes by
  effective-month (one salary per from_month, so two sources can't contradict) — the intended
  path for importing past income from another app (convert its export into a Butter backup
  JSON, then Merge). Coins/streak/wardrobe/set-asides still untouched by Merge.
- 🔧 Under the hood: new `salary_history` + `income_events` tables (additive; old backups load
  fine, BACKUP_VERSION still 1); `budget.monthly_budget` lives on as the "since forever" base
  salary that history rows override; pure math in `src/lib/incomeMath.ts` (`incomeForMonth`).

### `v1.5.3` — Polish & protection *(closes Phase 5)*
- ✨ **Splash screen:** proper launch splash (mascot logo on the cream background) via the
  existing `assets/splash-icon.png` from `gen-icons.mjs` — it was generated all along, just
  never wired into `app.json`.
- 🔧 **Backup restore is guarded:** `parseBackup` now shape-checks **every row** (expenses,
  categories, set-asides, groups, game state) before the destructive Replace — corrupted files
  are rejected with a readable "entry N" message and nothing is touched.
- 🐛 **Milestone chests once-ever:** claims recorded in `game_state.claimed_chests`; cycling a
  streak can no longer re-farm chests. Celebration/coin popup only announce a chest actually paid.
- 🔧 **Cleanup:** Phase-4 What's-New backfill removed (as scheduled); orphaned `app/history.tsx`
  + dead `App.tsx`/`index.ts` deleted; `insights`/`settings` migrated to theme tokens; donut has
  a screen-reader summary; trend-bar labels bumped for contrast.

### `v1.5.2` — Spending trend
- ✨ **12-month trend chart on Insights:** a bar chart of your last 12 months sits above the
  donut — see the trajectory at a glance; **tap a bar** to jump the whole screen (donut,
  breakdown, budget card) to that month. Appears once there's a second month of data.
- 🔧 Built as plain pressable Views (`src/components/TrendBars.tsx`), not SVG — react-native-web
  SVG hit-testing is unreliable; new `getMonthlyTotals()` query (native + web).

### `v1.5.1` — Info-only payments
- ✨ **"Info only" payments:** a recurring payment can now be marked **Info only** (Budget
  section of the payment editor) — it keeps its group, amount and due date (still appears in
  Due soon), but no longer reduces Spendable. Use it for payments you *also* log as expenses
  (e.g. a subscription charged to a card you track), so nothing is counted twice. Rows show a
  grey `info only` badge. Default for every payment stays "Deducts".
- 🔧 Under the hood: additive `allocations.info_only` column (old data/backups unaffected);
  the skip lives in `monthCommitment()` so the Money summary and Insights card both honour it.

### `v1.5.0` — Money screen: income, set-asides & recurring payments
- ✨ **Money screen** (Settings → Money, or tap the Insights budget card): monthly income
  (inline edit) + everything already spoken for, in one place.
- ✨ **Structured recurring payments:** user-created **groups** (Insurance, Subscriptions,
  Credit-card fees…) with an icon; each payment has an amount, a **billing cycle**
  (monthly / yearly) and a **due date** — "due 15th" or "due 3 Nov" — plus an optional note.
  A **Due soon** list shows the next payments across all groups. Groups can be renamed or
  deleted (payments survive, just ungrouped); new groups can be created inline while adding
  a payment.
- ✨ **One-off set-asides:** tag a big-ticket amount to a single month (new phone, a trip) so
  it never distorts other months.
- ✨ **Insights budget card** (per selected month): **Income · Set aside · Spendable**, a
  progress bar of Spent vs Spendable, **Remaining** (red when over) and a **savings-rate %**.
  Unset income shows a gentle "set your income" nudge instead.
- 🔧 **Cash-flow-true math:** `spendable = income − set-asides`; monthly recurring counts every
  month, **yearly counts only in its due month**, one-offs only in their tagged month. Yearly
  rows display a ≈/mo equivalent for context (display only). Set-asides shouldn't ALSO be
  logged as expenses (the screen says so) — that would double-count.
- 🔧 Under the hood: `allocations` gains group/cycle/due fields (additive, no migration; old
  backups load fine), new `allocation_groups` table, both in JSON backup/restore (Replace
  restores them; Merge leaves them untouched); pure math in `src/lib/allocationMath.ts`.

### Web storage durability quick win *(2026-07-09, no version bump)*
- 🔧 `navigator.storage.persist()` is requested at web init (`database.web.ts`, best-effort), and
  Settings shows a web-specific **7-day** backup nudge with the reason spelled out
  (`settings.tsx`). The larger fix — moving off the single `localStorage` key — is still open;
  see ROADMAP.

## Phase 4 — Gamification · `v1.4` *(Passes A–E and G shipped; Pass F story panels never built — see ROADMAP)*
Dress up Butter, earn coins, build streaks.

### `v1.4.10` — Hardening (from the v1.4.9 project review)
- 🐛 **Streak now tells the truth:** a broken streak used to keep showing its old count and multiplier until your next log silently reset it. Now the 🔥 chip, streak popup, coin popup and Butter's mood all reflect the *real* streak (0 once a day is missed), with a kind "your N-day streak paused — begin a new one today" note. New `effectiveStreak()` in `src/lib/streak.ts` drives all displays; the reward logic was already correct.
- 🐛 **Data-loss fix (dev mode):** "Wipe all data & re-seed" inside the dev sandbox used to delete the sandbox's own restore point (`dev_backup` in `app_meta`), so Exit restored nothing and real expenses were lost. `devResetAll` now preserves the sandbox key.

### `v1.4.9` — Collapsible months in transactions
- 🔧 **Collapsible months in transactions:** the transactions list groups by month with collapsible sections — only the current month is open by default (subtotals stay visible when collapsed); tap a month header to toggle.

### `v1.4.8` — Home transactions sheet
- 🔧 **Home transactions sheet:** the Recent list is now a 2-state "notification-shade" panel — swipe/drag up to expand into all transactions (grouped by month, with subtotals), drag the handle down to bring Butter back. Removes the "View all" button (the `/history` route is now orphaned). Built on gesture-handler pan + built-in Animated (`src/components/TransactionsSheet.tsx`); top bar + tab bar stay pinned.
- 🔧 **Insights month strip:** ordered latest-first (newest on the left).

### `v1.4.7` — Calculator keypad & restore fix
- ✨ **Calculator keypad:** the amount keypad does `+ − × ÷ =` (and `C`) — left-to-right, so you can work out a value (e.g. split a bill) before saving. Save auto-applies a pending op.
- 🐛 **Restore fix (web):** importing a JSON backup no longer silently fails after you pick the file — the old focus-based cancel detector raced the file read and could drop the selection. Now uses the input `change`/`cancel` events (`src/lib/fileio.ts`).
- 🔧 **Restore clarity:** the import dialog now explains Merge vs Replace, and Merge has its own confirm — Merge brings in **expense logs & categories only** (coins/streak/wardrobe unchanged); **Replace** restores everything. (No logic bug: `mergeData` intentionally skips `game_state`; `replaceAllData` already carries the full progress.) Forward note: room-decor furniture (now a backlog item) must live in `game_state` and be added to native `replaceAllData`'s explicit UPDATE so it restores too.

### Pass G — Polish · `v1.4.6`
- ✨ **G1 — "What's New" popup:** a recap pops up after every update, showing what changed since you last opened the app (stacked per-version sections with ✨ New / 🐛 Fix / 🔧 Change tags). Handles missing several updates at once. Gated off `whatsnew_seen_version` in `app_meta`, keyed to the app version; new installs are seeded silently (the coachmark covers them).
  - In-app content lives in `src/constants/changelog.ts` (hand-authored mirror of this file — keep in sync); logic in `src/lib/changelog.ts`; UI in `src/components/WhatsNewSheet.tsx`; mounted on Home. Dev panel: "Show What's New" + "Reset What's-New seen".
  - **⚠️ ONE-TIME Phase 4 backfill — remove at end of Phase 5:** existing pre-popup users (no `whatsnew_seen_version` yet) get a recap of all of Phase 4 (floored at `1.4.0`). Marked in `WhatsNewSheet.tsx` with a `PHASE 4 BACKFILL` comment. **Cleanup at end of Phase 5:** delete the backfill branch (null flag then falls through to silent-seed), drop the "Welcome back" intro copy, and optionally prune old 1.4.x entries from `changelog.ts`. *(Done — the backfill was removed in `v1.5.3`.)*
- ✨ **App icon & Add-to-Home (web PWA):** Butter has its own app icon (the bear's face on a butter tile, built from the in-app mascot SVG) + a web manifest, so it can be added to a phone's home screen. Icons generated by `scripts/gen-icons.mjs` (sharp) from `assets/icon.svg`/`icon-foreground.svg`; web head tags injected by `scripts/inject-web-head.mjs` (since `output:single` ignores `app/+html.tsx`).
- 🔧 **Dev:** in-app **Roadmap reader** (Developer → Docs) showing `docs/ROADMAP.md`, embedded at build time via `scripts/gen-roadmap.mjs` → `src/constants/roadmapText.ts`. *(Dev-only — not in the user-facing changelog popup.)*

### Fixes since `v1.4.5`
- 🐛 Number pad no longer selects the digit text when you tap quickly (web).
- 🐛 **Dev mode:** "Earned today" is now directly editable in the dev panel (it's a stored counter, not recomputed when you change the streak); exiting the dev sandbox via the banner now leaves the dev page, and dev edits can no longer touch real data once the sandbox is off.

### Pass E — Streak economy + popups · `v1.4.5` ✅
- ✨ **E1 — Coin multiplier economy:** streak multiplier ×1.0 → ×3.0 (at 3/7/14/30/100 days); daily coin **cap scales** with it (60 → 180); one-time **milestone chests**; new players get a **50-coin welcome grant**.
- ✨ **E2 — Shop overhaul:** re-priced 4-tier ladder (50 → 2,200); **rarity** tiles & badges — Basic (white) · Rare (blue) · Premium (purple) · Prestige (gold); item pictures on the cards; long names gently scroll (marquee).
- ✨ **Sell:** sell owned items for 50% back; **buy/sell confirmation** popup with the item picture + rarity.
- ✨ **E3 — Streak popup:** tap the 🔥 chip to see your streak, multiplier, the full tier ladder + chests, and a "streak safe" nudge.
- ✨ **E4 — Developer mode:** tap the version 7× to unlock a sandboxed dev panel (edit coins/streak/wardrobe, triggers, inspector); changes are discarded on exit. App versioning (v1.4.5).
- 🐛 **Fixes:** mascot no longer gets stuck on the celebrating face after a mood change; dev coins quick-add accumulates; Back works after a web refresh on any pushed screen; long-press to pet no longer selects text.
- ✨ **E5 — Coin popup:** tap the 🪙 chip for "Coins today" — a progress bar (today's earnings vs the daily limit, mint → gold), what each entry earns, and why the limit grows with your multiplier (`60 × ×mult`). Auto-opens (maxed state) when a log hits the cap.

### Pass D — Play gestures · `v1.4.4`
- ✨ In the play room: **tap Butter** to react (mood-appropriate gesture), **hold to pet** (cosy rock + happy face).

### Pass C — Changing room · `v1.4.3`
- ✨ Three-state Changing Room: play · room (panel closed) · dress-up (item panel).
- ✨ Try-before-buy (preview unowned items); Save Look persists the outfit.
- 🔧 **Revisions:** half-body baker apron (upper fur shows); held items follow the paw on a wave; tap-anywhere opens/closes the item panel (no more Wardrobe button); bigger Butter; "Turn" rotate; red "Reset"; **Save only items you own**; "Fitting Room" / "Leave" labels.

### Pass B — Buy/equip + Shop · `v1.4.2`
- ✨ Buy / equip / unequip data layer (coins deducted, persisted).
- ✨ **Shop** tab landing (coin balance + Wardrobe / Consumables / Invest cards); 🧥 hanger on Home → Wardrobe.

### Pass A — Outfit engine + art · `v1.4.1`
- ✨ Outfit overlay rendering (head / face / neck / body / held) composited on Butter, front & back.
- ✨ 14-item cosmetic catalog (bows, hats, crowns, glasses, scarves, aprons, overalls, dress, doughnut…).

## Phase 3 — Data portability · `v1.3`
Your data, yours to keep.
- ✨ Export **CSV** (this month / year / all) and full **JSON backup**.
- ✨ **Restore** from JSON — merge (add new) or replace (wipe & load).
- 🔧 Web build (react-native-web + localStorage) deployed to GitHub Pages.

## Phase 2 — Mascot, theme & animation · `v1.2`
Butter comes to life.
- ✨ Butter v2 — layered/jointed SVG mascot (grounded feet, paw pads), **hybrid animation** (body via transforms, arms via drawn pose frames).
- ✨ Moods derived from activity (sleepy / happy / excited); idle flourishes (drowsy tip, hops, wave-giggle, turn-around); tiered celebrations (coin-fly, confetti, milestone jump) + speech bubbles.
- ✨ Warm "butter" theme, Baloo 2 + Nunito fonts, first-run coachmark.

## Phase 1 — MVP expense tracker · `v1.1`
Core <5-second expense logging.
- ✨ Tap-Butter-to-add expense flow; shared add/edit sheet with keypad, category picker, date selection (Today/Yesterday/calendar), notes.
- ✨ Edit & delete entries; dynamic category order (most-used first); add custom categories (emoji + colour).
- ✨ Home: today total + recent list. **Insights:** month strip + category donut chart + legend. **History:** all expenses grouped by month. **Category drill-down** screen.
- ✨ SQLite (native) data layer; game-state scaffold (streak/coins/entries).
