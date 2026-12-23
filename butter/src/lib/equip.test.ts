import { describe, it, expect } from 'vitest';
import { applyEquip, slotTag, takenOffBy } from './equip';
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

describe('takenOffBy', () => {
  it('names the one-piece a bottom would take off', () => {
    expect(takenOffBy({ body: 'dress' }, skirt, byId)?.id).toBe('dress');
  });
  it('names the bottom a one-piece would take off', () => {
    expect(takenOffBy({ bottom: 'test_skirt' }, ITEMS_BY_ID.overalls, byId)?.id).toBe('test_skirt');
    expect(takenOffBy({ bottom: 'test_skirt', body: 'test_top' }, ITEMS_BY_ID.dress, byId)?.id).toBe('test_skirt');
  });
  it('is null when nothing in another slot comes off', () => {
    expect(takenOffBy({ bottom: 'test_skirt' }, ITEMS_BY_ID.apron, byId)).toBeNull();
    expect(takenOffBy({ body: 'test_top' }, skirt, byId)).toBeNull();
    expect(takenOffBy({ body: 'dress' }, ITEMS_BY_ID.overalls, byId)).toBeNull(); // same-slot swap, as ever
    expect(takenOffBy({}, ITEMS_BY_ID.dress, byId)).toBeNull();
  });
  it('agrees with applyEquip for every pair of shop items', () => {
    const all = Object.values(ITEMS_BY_ID);
    for (const worn of all) for (const item of all) {
      if (worn.slot === item.slot) continue;
      const cameOff = applyEquip({ [worn.slot]: worn.id }, item)[worn.slot] === undefined;
      expect(takenOffBy({ [worn.slot]: worn.id }, item)?.id ?? null, `${worn.id} then ${item.id}`).toBe(cameOff ? worn.id : null);
    }
  });
});

describe('slotTag', () => {
  it('marks one-pieces as covering both', () => {
    expect(slotTag(ITEMS_BY_ID.dress)).toBe('Body + Bottom');
    expect(slotTag(ITEMS_BY_ID.overalls)).toBe('Body + Bottom');
    expect(slotTag(ITEMS_BY_ID.apron)).toBe('Body');
    expect(slotTag(ITEMS_BY_ID.mini_skirt)).toBe('Bottoms');
  });
});
