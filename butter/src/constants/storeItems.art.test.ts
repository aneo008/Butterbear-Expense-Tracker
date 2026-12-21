import { describe, it, expect } from 'vitest';
import legacy from './__fixtures__/legacyItemArt.json';
import { STORE_ITEMS, ITEMS_BY_ID, itemFragment } from './storeItems';
import { ITEM_ART } from './itemArt.generated';

// The move to one SVG file per item must not change how any existing item looks.
const normalise = (s: string) => s.replace(/\s+/g, ' ').replace(/> </g, '><').trim();
const fixture = legacy as Record<string, { front: string; back?: string }>;

describe('item art moved to files', () => {
  for (const [id, art] of Object.entries(fixture)) {
    it(`${id} looks the same from the front and back`, () => {
      expect(normalise(ITEMS_BY_ID[id].front)).toBe(normalise(art.front));
      expect(normalise(itemFragment({ head: id }, 'head', 'back'))).toBe(normalise(art.back ?? ''));
    });
  }
  it('every catalog item has art', () => {
    for (const item of STORE_ITEMS) expect(ITEM_ART[item.id], item.id).toBeDefined();
  });
});
