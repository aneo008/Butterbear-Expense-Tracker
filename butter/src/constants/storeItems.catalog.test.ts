import { describe, it, expect } from 'vitest';
import { ITEMS_BY_ID, STORE_ITEMS, itemThumbSvg } from './storeItems';

const NEW_ITEMS = [
  ['hiking_bandana', 'Hiking Bandana', 'neck', 'basic', 60],
  ['bucket_hat', 'Bucket Hat', 'head', 'basic', 85],
  ['mini_skirt', 'Mini Skirt', 'bottom', 'rare', 200],
  ['trekking_pole', 'Trekking Pole', 'held', 'rare', 230],
  ['babydoll_gingham', 'Gingham Babydoll', 'body', 'rare', 290],
  ['babydoll_cloud', 'Cloud Babydoll', 'body', 'premium', 600],
  ['puffer_vest', 'Puffer Vest', 'body', 'premium', 750],
] as const;

describe('new wardrobe items', () => {
  for (const [id, name, slot, tier, price] of NEW_ITEMS) {
    it(`${id} is in the store as ${name}`, () => {
      expect(ITEMS_BY_ID[id]).toMatchObject({ name, slot, tier, price });
      expect(ITEMS_BY_ID[id].front.length).toBeGreaterThan(0);
    });
  }
  it('only the babydolls have sleeves', () => {
    for (const [id] of NEW_ITEMS) {
      expect(Boolean(ITEMS_BY_ID[id].sleeves), id).toBe(id.startsWith('babydoll_'));
    }
  });
  it('keeps the store sorted by rarity, then price', () => {
    const rank = { basic: 0, rare: 1, premium: 2, prestige: 3 };
    const keys = STORE_ITEMS.map(i => rank[i.tier] * 1e6 + i.price);
    expect(keys).toEqual([...keys].sort((a, b) => a - b));
  });
  it('frames the whole trekking pole in its thumbnail', () => {
    expect(itemThumbSvg(ITEMS_BY_ID.trekking_pole)).toContain('viewBox="-30 -30 60 92"');
  });
});
