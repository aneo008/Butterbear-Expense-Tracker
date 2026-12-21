import { describe, it, expect } from 'vitest';
import { formatSbd, CURRENCIES, investWalletSummary } from '../constants/currencies';
import { emptyInvestState, SBD_CENTS_PER_COIN } from './investMath';

describe('formatSbd', () => {
  it('formats cents with thousands separators and two decimals', () => {
    expect(formatSbd(2_500_000)).toBe('SBD 25,000.00');
    expect(formatSbd(5)).toBe('SBD 0.05');
    expect(formatSbd(0)).toBe('SBD 0.00');
  });
});

describe('CURRENCIES', () => {
  it('SBD is available and OSD waits for brokers', () => {
    expect(CURRENCIES.SBD.available).toBe(true);
    expect(CURRENCIES.SBD.rateLine).toBe('1 Butter coin = 100 SBD');
    expect(CURRENCIES.OSD.available).toBe(false);
    expect(CURRENCIES.OSD.rateLine).toBe('1 OSD = 1.3 SBD (for now)');
  });
});

describe('investWalletSummary', () => {
  it('is hidden while the wallet is empty', () => {
    expect(investWalletSummary(emptyInvestState())).toBeNull();
  });
  it('lists the SBD balance and the OSD balance', () => {
    expect(investWalletSummary({ ...emptyInvestState(), sbd_cents: 20 * SBD_CENTS_PER_COIN })).toEqual({
      sbd: '🍓 SBD 2,000.00',
      osd: '🐙 OSD 0.00',
    });
  });
});
