# Butter prices — the Google Sheet behind Invest prices (v1.9.2)

The owner's own Google Sheet. Butter reads it through "Publish to web" CSV links.

| Tab | Holds |
|---|---|
| Today | One row per ticker: `GOOGLEFINANCE` name, open, price, previous close, day high/low, 52-week high/low, trade time |
| History | One row per ticker per trading day: Date, Ticker, Open, Close. Filled once for 2025-12-22 to 2026-12-18; after that `butter-prices.gs` adds a row a day |
| Sources | Where each block of data came from |

## Daily updater (Apps Script)

1. In the sheet: **Extensions → Apps Script**.
2. Replace the editor's contents with `butter-prices.gs`, then **Save**.
3. Select `appendDailyPrices` and press **Run** once. Approve the permission prompt
   (it asks to edit this spreadsheet).
4. **Triggers** (clock icon) → **Add Trigger** → function `appendDailyPrices`, event source
   **Time-driven**, **Day timer**, **6pm to 7pm**. Check the project's time zone is
   New York (Project Settings) so this is after the US close.

## Publish for Butter

**File → Share → Publish to web** → choose the **History** tab, **Comma-separated values
(.csv)**, Publish; copy the link. Do the same for **Today**. Anyone with these links can read
the prices (nothing else in your Drive).
