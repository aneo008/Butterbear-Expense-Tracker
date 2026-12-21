import { describe, it, expect } from 'vitest';
import { colors } from '../constants/theme';

// WCAG relative luminance contrast against white.
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrastOnWhite = (hex: string) => 1.05 / (lum(hex) + 0.05);

describe('price move text colours', () => {
  it('up and down moves are readable on white (WCAG AA, 4.5:1)', () => {
    expect(contrastOnWhite(colors.upText)).toBeGreaterThanOrEqual(4.5);
    expect(contrastOnWhite(colors.downText)).toBeGreaterThanOrEqual(4.5);
  });
  it('down is warm orange-brown, not red', () => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(colors.downText.slice(i, i + 2), 16));
    expect(g / r).toBeGreaterThan(0.45); // red has almost no green
    expect(b).toBeLessThan(g);
  });
});
