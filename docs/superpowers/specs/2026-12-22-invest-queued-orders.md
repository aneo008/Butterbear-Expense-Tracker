# Butter Invest — queued practice orders

**Decision, 22 December 2026.** Keep Google Sheets for v1.9.2. Queue buys and sells in the
Brokers & Trading stage. The rules below are proposed for review before implementation.
No order processing is part of the Prices release.

## What updates when

- **Today** uses [GOOGLEFINANCE](https://support.google.com/docs/answer/3093281).
  The supplied 21 December snapshot showed trade times from 12:50:38 to 12:53:18 New York
  during the session. Quotes may lag by up to 20 minutes at source. This describes quote
  latency, not a promise to refresh every 15 or 20 minutes. Publication caching, an idle
  screen or an offline device can add delay. Show the quote's own date and time.
- **History** uses the [daily script](../../google-sheet/butter-prices.gs). The planned
  07:00–08:00 Singapore run reads Today and appends one open/close pair per valid ticker
  and trade date. It skips same-day entries before 16:30 New York and existing keys.
  A missing quote can leave a gap. The script does not retrieve missed dates automatically.
  It grows the sheet and does not prune old rows. At 14 symbols expect about 3,528 rows
  per year regardless of how often users check prices.
- **Butter** loads both published CSVs on screen mount and on manual watchlist refresh
  ([usePrices](../../../butter/src/lib/usePrices.ts)). It can show cached results. No timer.
- **First run confirmed.** The 22 December execution log and published data audit agree
  on 14 additions for 21 December. Verify repeat runs and holiday handling. During an open session compare several Today trade timestamps
  across fresh downloads against a New York clock. Record file arrival separately from
  trade time. Check that the opening field agrees with the eventual History row.

## Price and timing rule

Recommend a **next regular open** order. Show the delayed quote as an estimate. At final
confirmation, select the first scheduled US regular open strictly after submission. Use
a maintained exchange calendar in America/New_York with holidays, early closes, exceptional
closures and daylight saving. Store UTC submission and cutoff instants plus the target New
York session date. Calculate again on confirmation if the preview crossed the cutoff and
require confirmation of the new date. Block scheduling beyond known calendar coverage.

| Submitted in New York | Target assuming ordinary trading days |
|---|---|
| Monday 09:29:59 | Monday 09:30 |
| Monday 09:30 exactly, midday or after close | Tuesday 09:30 |
| Friday after close, Monday holiday | Tuesday 09:30 |

The cutoff is 21:30 Singapore during US daylight time and 22:30 during standard time.
A user seeing Monday's winners cannot retroactively buy at Monday's open or close.

**Option A — selected for initial trading release** — settle both sides from the exact target date's History
Open on the first successful sync after publication. This may be the next Singapore morning
or later if the app stays closed. Show the economic execution and processing times separately.
The close is for valuation only. Never use Today.Price, Prev close, a chart's provisional bar
or the first later row for execution. The VOO readback reconciles 670.70 minus a reported
2.0439 distribution to 668.66. Preserve raw prices and keep any future dividends separate.

**Option B — intraday confirmation parked for future development** — allow Today.Open after the cutoff only if its ticker, trade date,
regular-session time and open are valid and repeated checks establish consistency with
History. Fall back to the same session in History. This reduces waiting but complicates
corrections. A next-close model would also work with a strict pre-close cutoff, but would
require special handling for short sessions and changes the price users practise with.

## Order lifecycle

1. **Preview and confirm.** Display broker, ticker, side, available balance, estimated fees,
   target session in both time zones and cancellation deadline. Example: “Your order will use
   Tuesday’s opening price. You can cancel until the market opens. We’ll confirm it after
   Tuesday’s prices arrive.” Aim for an order placed within one minute. Avoid promising
   immediate ownership.
2. **Pending.** Persist a unique order ID and broker fee/rule version. Reserve a buy's
   maximum OSD spend including fees, or a sell's exact shares. Complete FX separately.
   Exclude reserves from transfers, conversion and other orders. Keep them in total account
   value exactly once. Cancellation before cutoff releases them. Replacing means cancelling
   and submitting anew.
3. **Locked.** Enforce the cutoff on every action including cancel, offline use, resume and
   restore. Never depend on a timer or a successful fetch to lock. Once locked, show
   “Waiting for opening price”. No changes even if the day's result is already public.
4. **Reconcile.** On launch, resume and refresh, process locked orders oldest first using
   validated fresh History. Require a unique positive finite opening price for the exact key.
   Detect conflicting duplicates before the chart parser collapses them. Retry gaps and
   malformed rows. After two further completed sessions without data, flag for repair and
   keep the order locked. Backfill the original session. Only a confirmed market closure
   moves the target to the next actual session. Review halts and splits before settlement.
5. **Fill or reject.** Calculate the largest allowed quantity within the budget after fees,
   rounding down to broker precision and enforcing minimums. Release unspent amounts.
   A sale credits net proceeds. Reject deterministically and release reserves if minimums,
   cash or fee rules fail. Never borrow, oversell or ask the user to choose after the fact.
6. **Save once.** Commit order state, reservation release, cash, position, fees and trade
   receipt together in the local investment ledger, keyed by order ID. Serialize cross-tab
   writes and recheck state. Include orders and reserves in backup/restore, deduplicate
   receipts and exclude price cache. A corrected row must never silently refill a trade.

A local-only simulator cannot prevent device clock changes, edited storage or old backup
replays. This protects normal use against hindsight. Competitive rankings or transferable
rewards would need trusted timestamps and authoritative state.

## Implementation sequence and acceptance checks

1. Prove the live sheet checks above. Add calendar and cutoff tests first, including both
   DST transitions, exact cutoff, night, weekend, holiday, early close and stale preview.
2. Test the ledger with competing orders, cancellations either side of the cutoff, a price
   gap above the buy budget, fractional and whole-share rules, fees and insufficient proceeds.
3. Test sync against stale, duplicate, missing and repaired rows, a week offline, interrupted
   writes, multiple tabs and restored backups. Assert one receipt per fill and balance conservation.
4. Add previews, pending orders, cancellation, wait states, receipts and lesson copy. Verify
   end to end with a simulated clock, then typecheck, full tests, release check and web export.
   Keep Butter's mint/peach palette and explain statuses in words.
