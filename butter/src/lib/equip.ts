import { EquippedMap, ITEMS_BY_ID, StoreItem } from '../constants/storeItems';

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
