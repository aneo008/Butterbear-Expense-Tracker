import { describe, it, expect } from 'vitest';
import { applyEquip } from './equip';
import { ITEMS_BY_ID, StoreItem } from '../constants/storeItems';

const skirt: StoreItem = { id: 'test_skirt', name: 'Skirt', slot: 'bottom', price: 1, tier: 'basic', front: '' };
const top: StoreItem = { id: 'test_top', name: 'Top', slot: 'body', price: 1, tier: 'basic', front: '' };
const byId = { ...ITEMS_BY_ID, test_skirt: skirt, test_top: top };

describe('applyEquip', () => {
  it('a bottom takes off a one-piece dress', () => {
    expect(applyEquip({ body: 'dress' }, skirt, byId)).toEqual({ bottom: 'test_skirt' });
  });
  it('a one-piece takes off the bottom', () => {
    expect(applyEquip({ bottom: 'test_skirt', body: 'test_top' }, ITEMS_BY_ID.overalls, byId)).toEqual({ body: 'overalls' });
  });
  it('a top or the apron goes with a bottom', () => {
    expect(applyEquip({ bottom: 'test_skirt' }, ITEMS_BY_ID.apron, byId)).toEqual({ bottom: 'test_skirt', body: 'apron' });
    expect(applyEquip({ bottom: 'test_skirt' }, top, byId)).toEqual({ bottom: 'test_skirt', body: 'test_top' });
  });
  it('replaces the item in the same slot without touching the input', () => {
    const before = { head: 'bow' };
    expect(applyEquip(before, ITEMS_BY_ID.crown, byId)).toEqual({ head: 'crown' });
    expect(before).toEqual({ head: 'bow' });
  });
});
