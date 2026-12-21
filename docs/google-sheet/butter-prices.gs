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
 */
function appendDailyPrices() {
  const ss = SpreadsheetApp.getActive();
  const tz = ss.getSpreadsheetTimeZone(); // America/New_York
  const today = ss.getSheetByName('Today').getRange('A2:J').getValues().filter(r => r[0]);
  const hist = ss.getSheetByName('History');

  const last = hist.getLastRow();
  const existing = new Set(
    last > 1
      ? hist.getRange(2, 1, last - 1, 2).getValues()
          .filter(r => r[0])
          .map(r => Utilities.formatDate(new Date(r[0]), tz, 'yyyy-MM-dd') + '|' + r[1])
      : []
  );

  const round2 = x => Math.round(x * 100) / 100;
  const rows = [];
  for (const r of today) {
    const [ticker, , open, price, , , , , , tradeTime] = r;
    if (!(tradeTime instanceof Date) || typeof open !== 'number' || typeof price !== 'number') continue;
    const day = Utilities.formatDate(tradeTime, tz, 'yyyy-MM-dd');
    if (existing.has(day + '|' + ticker)) continue;
    rows.push([day, ticker, round2(open), round2(price)]);
  }
  if (!rows.length) { console.log('Added 0 row(s).'); return; }
  // Grow the tab first: writing past its last row fails.
  const spare = hist.getMaxRows() - last;
  if (spare < rows.length) hist.insertRowsAfter(hist.getMaxRows(), rows.length - spare + 500);
  hist.getRange(last + 1, 1, rows.length, 4).setValues(rows);
  console.log(`Added ${rows.length} row(s).`);
}
