// User-facing changelog that feeds the "What's New" popup (WhatsNewSheet).
// Hand-authored mirror of docs/CHANGELOG.md — keep the two in sync as
// each pass ships. Entries are ordered NEWEST FIRST; `version` must be SemVer
// MAJOR.MINOR.PATCH (= product.phase.pass) so releasesSince() can compare them.

export type ChangeTag = 'new' | 'fix' | 'change';

export type ChangeItem = { tag: ChangeTag; text: string };

export type Release = {
  version: string; // e.g. "1.4.5"
  pass: string;    // e.g. "Pass E"
  title: string;   // short headline for the section
  date?: string;   // optional ISO date
  items: ChangeItem[];
};

export const RELEASES: Release[] = [
  {
    version: '1.9.4',
    pass: 'Phase 9',
    title: 'Trips, and a heads-up before outfit swaps',
    date: '2026-12-23',
    items: [
      { tag: 'new', text: 'Going somewhere? Make a trip in Insights → Trip, or from the ✈️ chip when you add an expense. While it’s on, everything you log goes to it. Tap the chip to leave one expense out.' },
      { tag: 'new', text: 'Type amounts in the trip’s currency and see the SGD as you type, using the exchange rate you set.' },
      { tag: 'new', text: 'See what the whole trip cost in Insights → Trip. Your months leave trips out, and your year includes them.' },
      { tag: 'change', text: "The Frilled Dress and Denim Overalls can't be worn with a skirt. Butter now asks before taking one off for the other, and those two are tagged Body + Bottom." },
    ],
  },
  {
    version: '1.9.3',
    pass: 'Phase 9',
    title: 'Real prices, pretend money',
    date: '2026-12-22',
    items: [
      { tag: 'new', text: 'Invest now has a watchlist: 14 real US stocks and funds, from Apple to Anthropic, with their latest prices (quotes may be delayed).' },
      { tag: 'new', text: 'Tap any stock for its page: price, the change from its previous close, up to a year of daily bars, and the key numbers, each with a tap-for-tip ⓘ.' },
      { tag: 'new', text: 'Four new lessons on the Learn shelf: what a stock is, what an ETF is, reading a stock page, and dividends.' },
    ],
  },
  {
    version: '1.9.2',
    pass: 'Phase 9',
    title: "Butter’s wardrobe",
    date: '2026-12-22',
    items: [
      { tag: 'new', text: 'Find seven new items in Shop → Wardrobe, including two babydoll tops, a mini skirt and a hiking outfit.' },
      { tag: 'new', text: 'Mix a top with a skirt and watch the sleeves move when Butter waves.' },
      { tag: 'new', text: 'Celebrate each purchase, then choose Wear it or Later.' },
    ],
  },
  {
    version: '1.9.1',
    pass: 'Phase 9',
    title: 'Patch notes, any time',
    date: '2026-12-21',
    items: [
      { tag: 'new', text: 'Missed an update? Settings → Patch notes now lists every update, newest first, with its version and date. Scroll down for older ones.' },
    ],
  },
  {
    version: '1.9.0',
    pass: 'Phase 9',
    title: 'Meet the bunnies',
    date: '2026-12-21',
    items: [
      { tag: 'new', text: 'Invest is open! Find it in the Shop — a place to learn investing with pretend money.' },
      { tag: 'new', text: 'Meet the Strawberry bunny 🍓: turn Butter coins into SBD, pretend money that stands in for the Singapore dollar (1 coin = 100 SBD). Tap a bunny any time to see what it stands for.' },
      { tag: 'new', text: 'You can always take back the coins you put in. Only profit on top comes back slowly — up to 200 coins a week.' },
      { tag: 'new', text: 'A short Invest tour (tap ? to replay it) and lessons on the Learn shelf — finish one for +10 coins the first time.' },
    ],
  },
  {
    version: '1.8.0',
    pass: 'Phase 8',
    title: 'Your data, safer',
    date: '2026-12-13',
    items: [
      { tag: 'fix', text: "If Butter ever can't save a change — say your browser's storage is full — you'll now see a warning with a one-tap backup, instead of the change quietly disappearing later." },
      { tag: 'fix', text: "If Butter can't read its saved data, it now stops and asks you what to do — download it, restore a backup, or start fresh — instead of starting over on its own." },
      { tag: 'fix', text: 'The note field when adding an expense has a little more breathing room.' },
    ],
  },
  {
    version: '1.7.3',
    pass: 'Phase 7',
    title: 'Gifts you already earned stay earned',
    date: '2026-08-30',
    items: [
      { tag: 'fix', text: 'Milestones you passed a long time ago are now recognised as already claimed, so rebuilding a streak past them won\'t offer you the same gift a second time. Your coins are unchanged — nothing is paid out or taken away.' },
    ],
  },
  {
    version: '1.7.2',
    pass: 'Phase 7',
    title: 'Claim your streak gifts',
    date: '2026-08-30',
    items: [
      { tag: 'change', text: 'Streak milestone gifts are now claimed by you, not added silently — hit a milestone and a popup lets you claim your coins. Not now? A 🎁 on the streak chip keeps it waiting; nothing is ever lost.' },
      { tag: 'new', text: 'The streak popup now shows which gifts you\'ve already claimed (🎁 ✓) and lets you claim any waiting ones right there — so after a streak resets you can see exactly what you\'ve earned before.' },
    ],
  },
  {
    version: '1.7.1',
    pass: 'Phase 7',
    title: 'Guided tour for new users',
    date: '2026-08-30',
    items: [
      { tag: 'new', text: 'New users now get a short guided tour of everything Butter can do — logging, streaks & coins, the shop, insights, money set-up and backups.' },
      { tag: 'new', text: 'Already know your way around? You can replay the tour any time from Settings → Replay tutorial.' },
    ],
  },
  {
    version: '1.7.0',
    pass: 'Phase 7',
    title: 'See every due date',
    date: '2026-08-30',
    items: [
      { tag: 'new', text: 'Tap "View all" on the Money page\'s Due soon card to open a full due-date calendar — every recurring payment grouped by month, with past dates greyed out so you can see what\'s already gone by.' },
      { tag: 'new', text: 'If a payment is due in the next 3 days, the app now reminds you when you open it — at most once a day. (Real phone notifications arrive with the native app.)' },
      { tag: 'fix', text: 'Due soon showed SGD 0.00 for percentage set-asides like a tithe. It now shows what they actually come to in the month they fall due.' },
    ],
  },
  {
    version: '1.6.5',
    pass: 'Phase 6',
    title: 'Set-aside changes with a start date',
    date: '2026-07-16',
    items: [
      { tag: 'new', text: 'Recurring payments and percentage set-asides now remember when their amount changed. Editing one defaults to "From a month on" — past months keep the old value, so your history stays true. Pick "Always" only when fixing a typo.' },
      { tag: 'new', text: 'An "Amount history" section in the payment editor lists every recorded change, and switching between Fixed and Percentage warns you if recorded changes would be hidden (they\'re kept, and come back when you switch back).' },
      { tag: 'fix', text: 'Group subtotals no longer count "Info only" payments (they never reduced Spendable, so the subtotal was overstating). Also fixed: switching Fixed ⇄ Percentage kept the old number in the input, which could save a wrong value.' },
    ],
  },
  {
    version: '1.6.4',
    pass: 'Phase 6',
    title: 'Data-safety fix',
    date: '2026-07-14',
    items: [
      { tag: 'fix', text: 'Fixed a rare but serious bug where a very old cached copy of the app could still load on some devices and silently erase newer data (like income or bonus entries) before catching up. The app now checks for updates before touching your data, and refreshes itself automatically if it\'s out of date.' },
    ],
  },
  {
    version: '1.6.3',
    pass: 'Phase 6',
    title: 'Tidier salary history',
    date: '2026-07-13',
    items: [
      { tag: 'fix', text: 'The Money page no longer lists every salary change you\'ve ever made — it now shows just the one currently in effect, with a "View past" link to see the rest, so the page stays short even after years of raises.' },
    ],
  },
  {
    version: '1.6.2',
    pass: 'Phase 6',
    title: 'Yearly analytics dashboard',
    date: '2026-07-13',
    items: [
      { tag: 'new', text: 'Insights now has a Month / Year toggle. Year view shows your income, set-asides and spending for the whole year, a category breakdown, and highlights — biggest month, top category, your biggest single expense, bonuses and one-offs.' },
      { tag: 'new', text: 'A "Compared to last year" card shows which categories went up or down, how many months you went over budget, and how your bonus dependency changed — once you have a second year of data.' },
      { tag: 'change', text: 'Tap any bar in the year\'s income or spending chart to jump straight to that month.' },
    ],
  },
  {
    version: '1.6.1',
    pass: 'Phase 6',
    title: 'Data-safety fix',
    date: '2026-07-13',
    items: [
      { tag: 'fix', text: 'Fixed a bug where having the app open in two places at once (e.g. the home-screen app and a browser tab) could cause a newly added entry — like a bonus — to silently disappear if the older tab saved something afterward. Every save now checks for the latest data first, so this can no longer happen.' },
    ],
  },
  {
    version: '1.6.0',
    pass: 'Phase 6',
    title: 'Month-aware Money screen',
    date: '2026-07-13',
    items: [
      { tag: 'fix', text: 'Tapping an old month\'s card on Insights now opens that month on the Money page instead of always showing today\'s.' },
      { tag: 'new', text: 'Viewing a past month shows a "Viewing ⟨Month⟩" banner with a one-tap way back, and scopes bonuses/one-offs to just that month.' },
    ],
  },
  {
    version: '1.5.10',
    pass: 'Phase 5',
    title: 'Data-safety fix',
    date: '2026-07-13',
    items: [
      { tag: 'fix', text: 'Fixed a bug where an old cached copy of the app (e.g. one kept open a long time without fully closing and reopening) could silently erase newer data — like recurring payments — the next time it saved. Closing and reopening the app now always loads your data safely, even from an old session.' },
    ],
  },
  {
    version: '1.5.9',
    pass: 'Phase 5',
    title: 'Recorded history for set-asides',
    date: '2026-07-13',
    items: [
      { tag: 'new', text: 'Recurring set-asides (like Tithe) can now keep a per-month history — log what you actually gave in a past month, browsable when you edit the payment. It\'s a record only: it doesn\'t change any month\'s Spendable, which still uses today\'s amount or percentage.' },
    ],
  },
  {
    version: '1.5.8',
    pass: 'Phase 5',
    title: 'Tidier Money page',
    date: '2026-07-12',
    items: [
      { tag: 'change', text: 'The Money page now shows only this month and upcoming bonuses & one-offs. Past ones move to a “Past income & one-offs” page (tap “View past ›”), so the page stays tidy as they add up — and you can still edit or delete them there.' },
    ],
  },
  {
    version: '1.5.7',
    pass: 'Phase 5',
    title: 'Percentage set-asides',
    date: '2026-07-12',
    items: [
      { tag: 'new', text: 'Set aside a percentage of your income — perfect for tithe or giving to parents. Choose whether it’s a % of your total income (bonuses included) or your salary only; the amount recalculates each month.' },
    ],
  },
  {
    version: '1.5.6',
    pass: 'Phase 5',
    title: 'Key in any month',
    date: '2026-07-12',
    items: [
      { tag: 'new', text: 'Set the income for any single month exactly — tap income, pick the month, choose “This month only”. Other months are untouched (your salary/default still fills them). Great for an irregular month.' },
    ],
  },
  {
    version: '1.5.5',
    pass: 'Phase 5',
    title: 'Phone-sized fix',
    date: '2026-07-12',
    items: [
      { tag: 'fix', text: 'The payment and income editors now scroll properly on phone-sized screens — no more cut-off fields, and Save/Delete/Cancel always stay in reach at the bottom.' },
    ],
  },
  {
    version: '1.5.4',
    pass: 'Phase 5',
    title: 'Every month, your true income',
    date: '2026-07-12',
    items: [
      { tag: 'new', text: 'Income is now tracked per month. Change your salary from any month (“6000 from Aug”) — past months keep their old salary, so history stays honest.' },
      { tag: 'new', text: 'Bonuses & extra income — tag a bonus, 13th month or freelance payment to its month; that month’s budget and savings rate include it, other months don’t.' },
      { tag: 'change', text: 'Merge (restore) now also brings in income history — bonuses and salary changes you don’t already have — so past income from another app can be imported safely.' },
    ],
  },
  {
    version: '1.5.3',
    pass: 'Phase 5',
    title: 'Polish & protection',
    date: '2026-07-11',
    items: [
      { tag: 'new', text: 'Butter now has a proper splash screen while the app loads.' },
      { tag: 'change', text: 'Restoring a backup is safer — corrupted files are rejected with a clear message before anything is touched.' },
      { tag: 'fix', text: 'Milestone streak chests are now once-ever — rebuilding a streak no longer re-pays chests you already opened.' },
    ],
  },
  {
    version: '1.5.2',
    pass: 'Phase 5',
    title: 'Spending trend',
    date: '2026-07-11',
    items: [
      { tag: 'new', text: 'Insights now shows your last 12 months as a bar chart — see your trajectory at a glance, and tap any bar to jump straight to that month.' },
    ],
  },
  {
    version: '1.5.1',
    pass: 'Phase 5',
    title: 'Info-only payments',
    date: '2026-07-11',
    items: [
      { tag: 'new', text: 'Mark a recurring payment as “Info only” — it keeps its due date and stays in Due soon, but doesn’t reduce Spendable. For payments you also log as expenses, so nothing is counted twice.' },
    ],
  },
  {
    version: '1.5.0',
    pass: 'Phase 5',
    title: 'Money — income & recurring payments',
    date: '2026-07-11',
    items: [
      { tag: 'new', text: 'New Money screen (Settings → Money) — set your monthly income and everything that’s already spoken for.' },
      { tag: 'new', text: 'Recurring payments in groups you create (Insurance, Subscriptions…) with the amount and due date — monthly (“due 15th”) or yearly (“due 3 Nov”), plus a Due-soon list.' },
      { tag: 'new', text: 'One-off set-asides — carve a big-ticket month (new phone, a trip) out of your spending so it doesn’t distort your months.' },
      { tag: 'new', text: 'Insights now opens with your month’s budget: Income · Set aside · Spendable, how much you’ve spent, what’s left, and your savings rate.' },
      { tag: 'change', text: 'Yearly payments only count against the month they’re due — other months stay honest.' },
    ],
  },
  {
    version: '1.4.10',
    pass: 'Pass G',
    title: 'Truthful streaks',
    date: '2026-07-06',
    items: [
      { tag: 'fix', text: 'Your streak now tells the truth — if a day gets missed it reads 0 straight away (with a kind “let’s start fresh” note), instead of showing the old number until your next log quietly resets it.' },
    ],
  },
  {
    version: '1.4.9',
    pass: 'Pass G',
    title: 'Tidier transactions',
    date: '2026-06-12',
    items: [
      { tag: 'change', text: 'Transactions group by month and months collapse — only the current month is open by default, so it’s easier to scan. Tap a month header to open or close it.' },
    ],
  },
  {
    version: '1.4.8',
    pass: 'Pass G',
    title: 'Home & Insights polish',
    date: '2026-06-08',
    items: [
      { tag: 'change', text: 'Home: swipe the Recent panel up to see all your transactions, swipe down to bring Butter back — the "View all" button is gone.' },
      { tag: 'change', text: 'Insights: the month strip now starts with the latest month on the left.' },
    ],
  },
  {
    version: '1.4.7',
    pass: 'Pass G',
    title: 'Calculator keypad',
    date: '2026-06-07',
    items: [
      { tag: 'new', text: 'The amount keypad is now a calculator — use +, −, ×, ÷ and = to work out a value (e.g. split a bill) before saving.' },
      { tag: 'fix', text: 'Restoring a JSON backup on the web app no longer silently fails after you pick the file.' },
      { tag: 'change', text: 'Restore now spells out that Merge brings in expense logs only — choose Replace to restore coins, streak and wardrobe too.' },
    ],
  },
  {
    version: '1.4.6',
    pass: 'Pass G',
    title: 'Update notes',
    date: '2026-06-07',
    items: [
      { tag: 'new', text: "What's New — a recap like this pops up after each update, so you never miss a change." },
      { tag: 'new', text: 'Butter now has its own app icon — add it to your phone’s home screen.' },
    ],
  },
  {
    version: '1.4.5',
    pass: 'Pass E',
    title: 'Streak economy & popups',
    items: [
      { tag: 'new', text: 'Coin multiplier — build a streak to earn ×1 → ×3 coins, with a daily limit that grows too.' },
      { tag: 'new', text: 'Milestone chests at 3/7/14/30/100-day streaks, plus a 50-coin welcome gift for new players.' },
      { tag: 'new', text: 'Shop overhaul — new price ladder, rarity tiers (Basic/Rare/Premium/Prestige) and item pictures.' },
      { tag: 'new', text: 'Sell items back for 50%, with a buy/sell confirmation that previews the item.' },
      { tag: 'new', text: 'Tap the 🔥 streak chip for your streak, multiplier and tier ladder.' },
      { tag: 'new', text: "Tap the 🪙 coin chip for today's coins vs your daily limit." },
      { tag: 'new', text: 'Developer mode (tap the version 7×) for a sandboxed testing panel.' },
      { tag: 'fix', text: 'Number pad no longer selects the digit text when you tap quickly.' },
      { tag: 'fix', text: 'Mascot no longer gets stuck mid-celebration; Back works after a web refresh.' },
    ],
  },
  {
    version: '1.4.4',
    pass: 'Pass D',
    title: 'Play with Butter',
    items: [
      { tag: 'new', text: 'In the play room: tap Butter to react, or hold to pet for a cosy rock.' },
    ],
  },
  {
    version: '1.4.3',
    pass: 'Pass C',
    title: 'Changing room',
    items: [
      { tag: 'new', text: 'Three-state changing room — play, dress up, and save your look.' },
      { tag: 'new', text: 'Try items on before you buy them.' },
    ],
  },
  {
    version: '1.4.2',
    pass: 'Pass B',
    title: 'Shop & wardrobe',
    items: [
      { tag: 'new', text: 'Buy, equip and unequip cosmetics; spend your coins.' },
      { tag: 'new', text: 'New Shop tab with your coin balance.' },
    ],
  },
  {
    version: '1.4.1',
    pass: 'Pass A',
    title: 'Dress up Butter',
    items: [
      { tag: 'new', text: 'Dress Butter up — 14 cosmetic items (bows, hats, crowns, glasses, scarves and more).' },
    ],
  },
];
