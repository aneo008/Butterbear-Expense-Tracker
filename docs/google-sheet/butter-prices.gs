/**
 * Butter prices — daily History updater (Google Apps Script, bound to the
 * "Butter prices" Google Sheet).
 *
 * Copies each ticker's open and latest price from the Today tab (GOOGLEFINANCE)
 * into the History tab as one row per trading day: Date | Ticker | Open | Close.
 * Run it once a day after the US close (see the trigger steps in
 * docs/google-sheet/README.md). It is safe to run more than once: a ticker's row
 * for a day is only added if it isn't there yet, so weekends and holidays add
 * nothing (GOOGLEFINANCE's trade time still shows the last trading day).
 *
 * Google only blocks scripts from reading *historical* GOOGLEFINANCE data; the
 * current-day values read here are allowed.
 *
 * Today's row is only written once the US market has closed (after 4:30pm New York,
 * leaving room for GOOGLEFINANCE's up-to-20-minute delay), so pressing Run during the
 * trading day can't save a mid-day price as the close.
 */
const CLOSE_AFTER_NY = '16:30';
function appendDailyPrices() {
  const ss = SpreadsheetApp.getActive();
  const tz = ss.getSpreadsheetTimeZone(); // America/New_York
  const today = ss.getSheetByName('Today').getRange('A2:J').getValues().filter(r => r[0]);
  const hist = ss.getSheetByName('History');

  const last = hist.getLastRow();
  // A date cell may be a real date or text; read both the same way.
  const dayOf = v => (v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v).trim().slice(0, 10));
  const existing = new Set(
    last > 1
      ? hist.getRange(2, 1, last - 1, 2).getValues()
          .filter(r => r[0])
          .map(r => dayOf(r[0]) + '|' + r[1])
      : []
  );
  const now = new Date();
  const todayNY = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  const beforeClose = Utilities.formatDate(now, tz, 'HH:mm') < CLOSE_AFTER_NY;

  const round2 = x => Math.round(x * 100) / 100;
  const rows = [];
  for (const r of today) {
    const [ticker, , open, price, , , , , , tradeTime] = r;
    if (!(tradeTime instanceof Date) || typeof open !== 'number' || typeof price !== 'number') continue;
    const day = Utilities.formatDate(tradeTime, tz, 'yyyy-MM-dd');
    if (day === todayNY && beforeClose) continue; // market still open: not a close yet
    if (existing.has(day + '|' + ticker)) continue;
    rows.push([day, ticker, round2(open), round2(price)]);
  }
  if (!rows.length) { console.log('Added 0 row(s).'); return; }
  // Grow the tab first: writing past its last row fails.
  const spare = hist.getMaxRows() - last;
  if (spare < rows.length) hist.insertRowsAfter(hist.getMaxRows(), rows.length - spare + 500);
  const target = hist.getRange(last + 1, 1, rows.length, 4);
  target.setValues(rows);
  hist.getRange(last + 1, 1, rows.length, 1).setNumberFormat('yyyy-mm-dd'); // keep ISO dates in the CSV
  console.log(`Added ${rows.length} row(s).`);
}
