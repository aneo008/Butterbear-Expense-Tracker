# Butter prices — the Google Sheet behind Invest prices (v1.9.3)

The owner's own Google Sheet. Butter reads it through "Publish to web" CSV links.

| Tab | Holds |
|---|---|
| Today | One row per ticker: `GOOGLEFINANCE` name, open, price, previous close, day high/low, 52-week high/low, trade time |
| History | One row per ticker per trading day: Date, Ticker, Open, Close. Filled once for 2025-12-22 to 2026-12-18; after that `butter-prices.gs` adds a row a day |
| Sources | Where each block of data came from |

## Time zone

**File → Settings → Time zone: (GMT-05:00) New York.** The Today tab's trade times and every
History date are read in the spreadsheet's time zone, and Butter labels them "New York".

## Daily updater (Apps Script)

1. In the sheet: **Extensions → Apps Script**.
2. Replace the editor's contents with `butter-prices.gs`, then **Save**.
3. Select `appendDailyPrices` and press **Run** once. Approve the permission prompt
   (it asks to edit this spreadsheet). It's safe at any time: during US trading hours it
   skips today, because today's price isn't a close yet.
4. **Triggers** (clock icon) → **Add Trigger** → function `appendDailyPrices`, event source
   **Time-driven**, **Day timer**, at a time just after the US close (4pm New York). The
   form shows times in your account's time zone: in Singapore that is **7am to 8am**
   (6–7pm New York in winter; 7–8pm in US summer time, still after the close).

The History tab had 10,000 spare rows added on 2026-12-21 (about three years of daily
rows). The current version of the script also adds rows itself when it runs low; paste it
again in Apps Script to pick that up.

## Publish for Butter

**File → Share → Publish to web** → choose the **History** tab, **Comma-separated values
(.csv)**, Publish; copy the link. Do the same for **Today**. Anyone with these links can read
the prices (nothing else in your Drive).
