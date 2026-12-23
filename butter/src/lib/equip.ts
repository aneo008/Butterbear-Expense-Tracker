import { EquippedMap, ITEMS_BY_ID, Slot, StoreItem } from '../constants/storeItems';

// The one rule for putting an item on Butter, shared by storage (equipItem) and
// the closet's fitting preview so they can't drift. One item per slot; and a
// one-piece body item (dress, overalls) can't be worn with a bottom — putting
// either on takes the other off.
export function applyEquip(
  equipped: EquippedMap,
  item: Pick<StoreItem, 'id' | 'slot' | 'onePiece'>,
  byId: Record<string, StoreItem> = ITEMS_BY_ID
): EquippedMap {
  const next: EquippedMap = { ...equipped, [item.slot]: item.id };
  if (item.slot === 'bottom' && next.body && byId[next.body]?.onePiece) delete next.body;
  if (item.slot === 'body' && item.onePiece) delete next.bottom;
  return next;
}

/** The item in ANOTHER slot that putting `item` on would take off, or null. (Swapping
 *  within a slot is the normal way to change and isn't reported.) Derived from
 *  applyEquip, so the warning can't disagree with what actually happens. */
export function takenOffBy(
  equipped: EquippedMap,
  item: Pick<StoreItem, 'id' | 'slot' | 'onePiece'>,
  byId: Record<string, StoreItem> = ITEMS_BY_ID
): StoreItem | null {
  const next = applyEquip(equipped, item, byId);
  const lost = (Object.keys(equipped) as Slot[]).find(s => s !== item.slot && equipped[s] && !next[s]);
  return lost ? byId[equipped[lost]!] ?? null : null;
}

const SLOT_LABELS: Record<Slot, string> = {
  head: 'Head', face: 'Face', neck: 'Neck', body: 'Body', bottom: 'Bottoms', held: 'Held',
};

/** The tag on a wardrobe card: which part of Butter the item covers. */
export function slotTag(item: Pick<StoreItem, 'slot' | 'onePiece'>): string {
  return item.onePiece ? 'Body + Bottom' : SLOT_LABELS[item.slot];
}
