import { describe, it, expect } from 'vitest';
import { STOCK_TIPS } from '../constants/stockTips';

describe('stock tips', () => {
  it('cover every number on the stock page, briefly', () => {
    expect(Object.keys(STOCK_TIPS).sort()).toEqual(
      ['change', 'chart', 'dayRange', 'expenseRatio', 'open', 'prevClose', 'price', 'range52', 'tracks'].sort());
    for (const [k, t] of Object.entries(STOCK_TIPS)) {
      expect(t.title.length, k).toBeGreaterThan(0);
      expect(t.body.length, k).toBeLessThanOrEqual(160);
      expect(/you should buy|guaranteed|recommend/i.test(t.body), k).toBe(false);
    }
  });
  it('the chart tip explains both bar colours', () => {
    expect(STOCK_TIPS.chart.body).toMatch(/mint/i);
    expect(STOCK_TIPS.chart.body).toMatch(/peach/i);
  });
});
