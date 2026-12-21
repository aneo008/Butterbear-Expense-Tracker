import { describe, it, expect } from 'vitest';
import { revealSpec, wearBoughtItem, revealTap } from './reveal';
import { TIER_META, StoreItem } from '../constants/storeItems';

describe('revealSpec — the celebration grows with rarity', () => {
  it('basic is a quick pop', () => {
    expect(revealSpec('basic')).toEqual({ durationMs: 600, sparkle: true, glowRing: false, rays: false, rayColor: null, confetti: false, haptic: 'light' });
  });
  it('rare adds a glow ring', () => {
    expect(revealSpec('rare')).toMatchObject({ glowRing: true, rays: false, haptic: 'medium' });
  });
  it('premium adds rays in its rarity colour', () => {
    expect(revealSpec('premium')).toMatchObject({ rays: true, rayColor: TIER_META.premium.badgeBg });
  });
  it('prestige is the full show', () => {
    expect(revealSpec('prestige')).toMatchObject({
      durationMs: 1500, rays: true, rayColor: TIER_META.prestige.badgeBg, confetti: true, haptic: 'success',
    });
  });
  it('gets slower as rarity rises', () => {
    const d = (['basic', 'rare', 'premium', 'prestige'] as const).map(t => revealSpec(t).durationMs);
    expect(d[1]).toBeGreaterThan(600);
    expect(d[2]).toBeGreaterThan(d[1]);
    expect(d[2]).toBeLessThan(1500);
  });
});

describe('wearBoughtItem', () => {
  it('saves only the bought item, never an unowned item being tried on', () => {
    const skirt: StoreItem = { id: 'test_skirt', name: 'Skirt', slot: 'bottom', price: 1, tier: 'basic', front: '' };
    const r = wearBoughtItem({ head: 'bow' }, { head: 'bow', body: 'dress' }, skirt);
    expect(r.save).toEqual({ head: 'bow', bottom: 'test_skirt' });
    expect(r.fitting).toEqual({ head: 'bow', bottom: 'test_skirt' });
  });
});

describe('revealTap — taps before the reveal settles only skip', () => {
  it('a tap anywhere while it plays skips to the end', () => {
    expect(revealTap(false, 'backdrop')).toBe('skip');
    expect(revealTap(false, 'card')).toBe('skip');
  });
  it('once settled, the backdrop closes and the card does nothing', () => {
    expect(revealTap(true, 'backdrop')).toBe('close');
    expect(revealTap(true, 'card')).toBe('none');
  });
});
