# Travel trips: design

**Status:** approved by the user 2026-12-23 · **Date:** 2026-12-23 · **Version:** `v1.9.4` (ships before Invest brokers)

## Why

Trip spending is large, short-lived and unlike a normal month. Logged as ordinary expenses it
distorts that month's stats, and there is no way to see what a trip cost. The user wants to log
quickly while overseas, see each trip on its own, and still get true overall totals (all Food,
trips included).

## Goals

1. While travelling, logging an expense to the trip takes no extra taps.
2. A trip has its own stats view and does not distort the months it falls in.
3. Year totals still include trips, by category.
4. Amounts can be typed in the trip's currency.
5. Finished trips never clutter the calculator.

## Non-goals

- Trip budgets, or linking trips to set-asides (the user does not set money aside for trips).
- Live exchange rates, more than one currency per trip, splitting costs with other people.
- Location detection or phone notifications.
- Bulk-moving old expenses into a trip. They can be moved one at a time by editing.
- An app-wide currency setting (roadmap item 13). SGD stays the home currency.

## Anti-goals

- Travel mode switching on or off without the user doing it.
- Money disappearing: whenever a total leaves a trip out, the screen says so and by how much.
- An expense's saved SGD amount changing without the user agreeing.
- Losing trips or trip links in a backup, a restore, a merge, or an older cached build.

## Approaches

| Approach | Trade-off |
|---|---|
| **Trips + on/off switch (picked)** | No extra tap per expense, and nothing moves silently. The user must remember to finish, so an end-date reminder covers that. |
| Trips that follow dates | Nothing to remember, but a changed flight or wrong date files spending in the wrong place. |
| Pick a trip on every expense | Simplest, but an extra tap each time and easy to forget. |

Money Lover's Travel Mode is the closest precedent: create an event, switch the mode on, and new
transactions are assigned to it until it is switched off (read via search excerpts of its help
article, not the full page).

## Decided by the user (2026-12-23)

- Trips with an on/off switch. It persists until turned off, and finished trips leave the calculator.
- Months leave trips out and show a line saying how much was left out.
- A trip that crosses into a new year counts **wholly in the year it started**.
- One exchange rate per trip, set in the trip's settings.
- No set-aside linking.

## Behaviour

Items marked † are design calls the user has not explicitly confirmed.

### A trip

- Fields: name, start date (required, defaults to today †), end date (optional), currency
  (defaults to SGD), and rate (can be added later; needed before any foreign amount is saved).
- "Turn on now" starts on when the trip has begun and is not already over; otherwise off.
- The start date is required because it decides the trip's year.
- The rate is entered as `1 SGD = ___ JPY`, with a control to type it the other way round †.
- States: **planned** (not on), **on**, **finished**. Only one trip is on at a time †. Turning
  one on while another is on asks first, then sets the other back to planned.
- A finished trip can be reopened †.
- Deleting a trip keeps its expenses, which return to their normal months †. The confirmation
  says so.

### Calculator

- No unfinished trips: a small `✈️ Trip` chip opens "New trip".
- A trip is on: one chip, `✈️ Japan`, already selected. Tap to deselect for a home bill.
- Only planned trips: one unselected chip for the one starting soonest, for flights and hotels
  booked early. With several unfinished trips, a `▾` on the chip opens the list.
- Finished trips never appear when adding. When editing, the list also includes finished trips,
  so late corrections and old expenses can be moved in.
- New entries start in SGD before the trip's start date, or while it has no rate, and in the trip's
  currency after that.
- With a foreign currency showing, the amount is in that currency with the SGD value beneath
  (`JPY 1,200` / `≈ SGD 10.43`). Tapping the currency label switches that entry to SGD, for
  things paid in SGD.
- Switching currency changes the label, never the digits typed.
- Save is disabled if the amount converts to less than SGD 0.01.

### Home

- While a trip is on, a `✈️ Japan · on` pill shows. Tapping it opens the trip.
- "Today" still includes trip spending: it answers "what did I spend today" †.
- In the transactions list, trip entries stay in date order with a ✈️ tag. The month header total
  matches Stats (trip left out) and shows `+ ✈️ SGD 2,140.00` beside it †.
- Coins, streaks and celebrations are unchanged.

### Reminders

Shown on opening the app, in the existing launch pop-up queue, at most once a day each:

- On or after the start date, not on and not past its end date: "Japan starts today. Turn on
  travel mode?"
- After the end date, still on: "Welcome back! Finish Japan?" with **Finish** and **Still
  travelling**. "Still travelling" asks for a new end date or clears it.

### Stats: Month

- The donut, category list, category drill-down, Remaining, savings rate and 12-month trend all
  leave trips out.
- Under the budget card, one line per trip with spending dated in that month:
  `✈️ Japan · SGD 2,140.00 · not counted here ›`. It opens the trip.
- If the month has only trip spending, the empty state still shows this line.

### Stats: Year

- Year total = non-trip expenses dated in that year + **all** expenses of trips that started in it.
- This applies to the budget card, category donut and list, top category, and comparison with last
  year. "Biggest expense" shows everyday spending only.
- "Spending by month" bars, biggest and lightest month, and overspent months leave trips out, as
  in Month view. A card
  below Highlights, `✈️ Trips in 2026`, gives the year's trip total and lists each trip that
  started that year, newest first. Tapping one opens it. It is hidden if there are none.
- Example: a trip from 28 Dec 2026 to 5 Jan 2027 counts fully in 2026, including January's spending.
- Consequence: flights bought in December 2026 for a trip starting in January 2027 count in 2027.
  Until then they appear in the Trip view and in December's "not counted here" line, not in 2026.

### Stats: Trip (new, beside Month and Year)

- A strip of trips, newest start first, plus `+ New`. Opens on the trip that is on, otherwise the
  most recent. With no trips, a short explanation and "New trip".
- Header: name, dates, state, and Turn on / Finish / Reopen / Edit.
- Total in SGD, plus the foreign-currency total of entries typed in that currency.
- Average per day (user decision): everything in the trip, including flights paid months ahead and
  late charges, divided by the full trip length. With no end date, the days so far.
- Donut and category list. Tapping a category lists that trip's entries, which can be edited.

### Changing the rate

- A new rate applies to new expenses. If the trip already has foreign-currency entries, Butter asks:
  "Update the 12 already logged too?" **Update all** or **Only new ones** †.
- Editing an old entry's note, date or category never re-converts it. Changing its amount uses the
  trip's current rate.
- Changing the currency itself is blocked once the trip has foreign-currency entries †.
- Moving a foreign-currency entry out of its trip, or to another trip, keeps its SGD value.
- A trip that has started but is not on can be finished directly, without turning it on first.

## Data

- New `trips` collection: `id, name, start_date, end_date, currency, rate, status, created_at`.
  `rate` is foreign units per 1 SGD, whichever way it was typed.
- Expenses gain optional `trip_id`, `original_amount`, `original_currency`. `amount` stays SGD, so
  existing sums keep working. Expenses without these fields are ordinary ones.
- An expense whose trip no longer exists is treated as an ordinary expense.
- **Backup:** full backup and restore carry trips and the new fields, with each row validated.
  Backups from before this feature still load. Merge adds trips by id, never as "on" when another
  trip is already on.
- **CSV:** adds `trip`, `original_amount`, `original_currency` at the end of the existing columns.
- **Storage rules** (`ROADMAP.md`, Scope rules): new fields are added spread-first in
  `applyParsed()`, and every new mutator calls `resync()` first. `trips` joins the array fields
  that `isButterDB()` checks.
- `queries.ts` (native) mirrors the web layer, because roadmap item 7 is undecided and
  type-checking depends on it.

## Facts this design rests on (checked at `08cbf4e`)

- SGD is hard-coded in the screens and there is no conversion anywhere.
- Expense dates cannot be in the future (`DateField.web.tsx` sets `max` to today), so early
  bookings are logged on the day they were paid.
- `yearSummary()` derives the year's spend by summing its monthly totals. The year-started rule
  needs trip spending passed in separately, not mixed into those months.
- `updateExpense()` on web assigns named fields only, so an older cached build editing a trip
  expense leaves its trip link intact. It would, however, leave `original_amount` out of date.
- The one-off set-asides help text suggests using them for "a trip". Someone who does that and also
  logs the trip has both deducted in the year view. The user does not do this, so it is only noted.

## Testing

- Pure maths: conversion and rounding, year attribution across New Year, average per day, month and
  year totals reconciling with the sum of all expenses.
- Web data layer: one trip on at a time, finish, delete keeps expenses, rate update both ways,
  merge, backup round trip, and loading data from before trips.
- By hand in a browser at phone width: the calculator with a trip on, off and planned, and each
  stats view.

## Left to the builder

Component boundaries, exact styling within the existing theme, the currency list, and helper names.

## Settled after approval

- **Release order (user, 2026-12-23):** trips ship first, as `v1.9.4`. Invest brokers moves back.
- **While planning (builder's calls):** the start reminder asks once per trip, not daily, so it does
  not nag. Finishing a trip with no end date, or a later one, sets the end date to today. An SGD
  expense moved into a foreign-currency trip stays in SGD. Taking an untouched foreign entry out of
  its trip shows its saved SGD amount, the one exception to "digits never change".
- **User decisions, later on 2026-12-23:** ask before switching from one trip to another; when a trip
  starts while another is on, offer to switch; the SGD line updates as you type and follows the
  running total; the CSV gets three trip columns; "Biggest expense" leaves trips out, and the Year
  view gets a section listing that year's trips.
- **Paying ahead (user decisions):** log on the day paid against the planned trip. Entries start in
  SGD until the start date, the rate can be added later, and it all counts in the daily average.
