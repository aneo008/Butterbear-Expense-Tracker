// v1.9.0 Invest: the two pretend currencies. Copy here is what the tap-to-explain
// card (CurrencySheet) shows, so a user who forgets can always check.
import { colors } from './theme';
import { SBD_CENTS_PER_COIN, InvestState, WEEKLY_PROFIT_CAP } from '../lib/investMath';

export type CurrencyCode = 'SBD' | 'OSD';

export type CurrencyInfo = {
  name: string;
  bunny: string;
  standsFor: string;
  color: string;
  lightColor: string;
  available: boolean;
  rateLine: string;
  howToGet: string;
};

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  SBD: {
    name: 'Strawberry Dollar',
    bunny: 'the Strawberry bunny',
    standsFor: 'Pretend money that stands in for the Singapore dollar.',
    color: colors.strawberry,
    lightColor: colors.strawberryLight,
    available: true,
    rateLine: '1 Butter coin = 100 SBD',
    howToGet: `Turn Butter coins into SBD in your Invest wallet. You can always take back what you put in; profit on top comes back at up to ${WEEKLY_PROFIT_CAP} coins a week.`,
  },
  OSD: {
    name: 'Osaka Dollar',
    bunny: 'the Osaka bunny',
    standsFor: 'Pretend money that stands in for the US dollar. US stocks are priced in it.',
    color: colors.osaka,
    lightColor: colors.osakaLight,
    available: false,
    rateLine: '1 OSD = 1.3 SBD (for now)',
    howToGet: 'Arrives with brokers in a coming update.',
  },
};

/** 2_500_000 cents → "SBD 25,000.00". */
export function formatSbd(cents: number): string {
  const whole = Math.floor(cents / 100);
  const frac = String(cents % 100).padStart(2, '0');
  return `SBD ${whole.toLocaleString('en-US')}.${frac}`;
}

/** The Invest wallet as two short lines — 🍓 SBD balance, 🐙 OSD balance — shown
 *  beside coin balances so a balance that dropped after converting doesn't read
 *  as coins lost. null while the wallet is empty. OSD has no balance until
 *  brokers arrive, so it reads 0.00. */
export function investWalletSummary(s: InvestState): { sbd: string; osd: string } | null {
  if (s.sbd_cents <= 0) return null;
  return { sbd: `🍓 ${formatSbd(s.sbd_cents)}`, osd: '🐙 OSD 0.00' };
}

/** Whole coins an SBD amount is worth. */
export function sbdCentsToCoins(cents: number): number {
  return Math.floor(cents / SBD_CENTS_PER_COIN);
}
