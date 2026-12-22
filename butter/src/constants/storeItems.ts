// Butter's cosmetics catalog (Phase 4). Each item is a small SVG fragment
// positioned on v2 Butter's coordinates (viewBox 240x264). Items compose as
// overlay layers in getLayers — see mascotLayers.ts.
//
// Locked art principles (from Pass A iteration):
//  1. Body garments are full TORSO width (x60..180) so a raised arm reveals no
//     bare-fur gap.
//  2. Arms render IN FRONT of the body garment (paws poke out over clothes).
//  3. Garments sit on the visible torso BELOW the neck — never up under the head.

import { ITEM_ART, SleeveSet } from './itemArt.generated';

export type Slot = 'head' | 'face' | 'neck' | 'body' | 'bottom' | 'held';

// Item rarity, borrowed from the universal game loot ladder (Genshin's
// gray→green→blue→gold tiles, MapleStory's grade colors): the price tier is
// surfaced as a colored backing tile behind the item + a rarity badge.
// Order (ascending): basic (white) → rare (green) → premium (blue) → prestige (gold).
export type Tier = 'basic' | 'rare' | 'premium' | 'prestige';

export type StoreItem = {
  id: string;
  name: string;
  slot: Slot;
  price: number;
  tier: Tier;
  front: string;       // SVG fragment (front view)
  back?: string;       // SVG fragment (back view); defaults handled in getLayers
  sleeves?: SleeveSet; // body garments only: sleeve frames that follow the arm poses
  onePiece?: true;     // body garment that covers the legs too — can't be worn with a bottom
  thumb?: string;      // thumbnail viewBox override, for items bigger than their slot's frame
};

// Rarity presentation. `tile` = the backing color behind the item thumbnail;
// `badgeBg`/`badgeText` = the small rarity pill on the card.
export const TIER_META: Record<Tier, { label: string; tile: string; badgeBg: string; badgeText: string }> = {
  basic:    { label: 'Basic',    tile: '#F0EADD', badgeBg: '#E3D8C4', badgeText: '#8A7B66' },
  rare:     { label: 'Rare',     tile: '#CFE0F5', badgeBg: '#6E9BC4', badgeText: '#FFFFFF' },
  premium:  { label: 'Premium',  tile: '#E6DCF5', badgeBg: '#9C7FC7', badgeText: '#FFFFFF' },
  prestige: { label: 'Prestige', tile: '#F8E3AE', badgeBg: '#ECB13F', badgeText: '#5A4632' },
};

// Per-slot crop windows that frame each item nicely in a square thumbnail. Item
// fragments are drawn on Butter's 240×260 body coords, so we zoom the viewBox to
// the region that slot occupies. Held items are drawn at the origin.
const SLOT_THUMB: Record<Slot, string> = {
  head: '74 -6 92 92',
  face: '62 62 116 116',
  neck: '72 142 96 96',
  body: '48 150 144 144',
  bottom: '48 180 144 144',
  held: '-21 -21 42 42',
};

// Standalone SVG thumbnail for an item (front view), framed for its slot.
export function itemThumbSvg(item: StoreItem): string {
  const sleeves = item.sleeves ? item.sleeves.right.rest + item.sleeves.left.rest : '';
  return `<svg viewBox="${item.thumb ?? SLOT_THUMB[item.slot]}" xmlns="http://www.w3.org/2000/svg">${item.front}${sleeves}</svg>`;
}

// Shop metadata. Art lives in assets/items/<id>.svg (→ itemArt.generated.ts).
const CATALOG: Omit<StoreItem, 'front' | 'back' | 'sleeves'>[] = [
  // Basic (white) — starter hooks
  { id: 'bow', name: 'Pink Bow', slot: 'head', price: 50, tier: 'basic' },
  { id: 'hiking_bandana', name: 'Hiking Bandana', slot: 'neck', price: 60, tier: 'basic', thumb: '62 112 116 116' },
  { id: 'scarf', name: 'Red Scarf', slot: 'neck', price: 70, tier: 'basic' },
  { id: 'glasses', name: 'Round Glasses', slot: 'face', price: 80, tier: 'basic' },
  { id: 'bucket_hat', name: 'Bucket Hat', slot: 'head', price: 85, tier: 'basic', thumb: '52 -28 136 136' },
  { id: 'apron', name: 'Baker Apron', slot: 'body', price: 90, tier: 'basic' },
  // Rare (green) — mid
  { id: 'party_hat', name: 'Party Hat', slot: 'head', price: 180, tier: 'rare' },
  { id: 'mini_skirt', name: 'Mini Skirt', slot: 'bottom', price: 200, tier: 'rare', thumb: '34 140 172 172' },
  { id: 'bowtie', name: 'Bow Tie', slot: 'neck', price: 220, tier: 'rare' },
  { id: 'trekking_pole', name: 'Trekking Pole', slot: 'held', price: 230, tier: 'rare', thumb: '-30 -30 60 92' },
  { id: 'doughnut', name: 'Doughnut', slot: 'held', price: 240, tier: 'rare' },
  { id: 'toque', name: 'Chef Toque', slot: 'head', price: 280, tier: 'rare' },
  { id: 'babydoll_gingham', name: 'Gingham Babydoll', slot: 'body', price: 290, tier: 'rare', thumb: '42 104 156 156' },
  { id: 'sunglasses', name: 'Sunglasses', slot: 'face', price: 300, tier: 'rare' },
  // Premium (blue)
  { id: 'tiara', name: 'Tiara', slot: 'head', price: 500, tier: 'premium' },
  { id: 'babydoll_cloud', name: 'Cloud Babydoll', slot: 'body', price: 600, tier: 'premium', thumb: '42 104 156 156' },
  { id: 'pearls', name: 'Pearl Necklace', slot: 'neck', price: 650, tier: 'premium' },
  { id: 'puffer_vest', name: 'Puffer Vest', slot: 'body', price: 750, tier: 'premium', thumb: '42 104 156 156' },
  { id: 'overalls', name: 'Denim Overalls', slot: 'body', price: 800, tier: 'premium', onePiece: true },
  { id: 'crown', name: 'Gold Crown', slot: 'head', price: 1000, tier: 'premium' },
  // Prestige (gold) — capstone
  { id: 'dress', name: 'Frilled Dress', slot: 'body', price: 2200, tier: 'prestige', onePiece: true },
];

export const STORE_ITEMS: StoreItem[] = CATALOG.map(meta => {
  const art = ITEM_ART[meta.id];
  return { ...meta, front: art?.front ?? '', back: art?.back, sleeves: art?.sleeves };
});

export const ITEMS_BY_ID: Record<string, StoreItem> = Object.fromEntries(
  STORE_ITEMS.map(i => [i.id, i])
);

export type EquippedMap = Partial<Record<Slot, string>>;

// Resolve the SVG fragment for a slot's equipped item, for the given facing.
export function itemFragment(equipped: EquippedMap, slot: Slot, facing: 'front' | 'back'): string {
  const id = equipped[slot];
  if (!id) return '';
  const item = ITEMS_BY_ID[id];
  if (!item) return '';
  if (facing === 'back') return item.back ?? '';
  return item.front;
}
