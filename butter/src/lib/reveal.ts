import { EquippedMap, StoreItem, Tier, TIER_META } from '../constants/storeItems';
import { applyEquip } from './equip';

// The "It's yours!" purchase celebration grows with rarity (common reward-reveal
// practice: quiet for common, longer and brighter for rare). Pure so it's tested;
// PurchaseRevealSheet turns it into motion.
export type RevealSpec = {
  durationMs: number;
  sparkle: boolean;
  glowRing: boolean;
  rays: boolean;
  rayColor: string | null;
  confetti: boolean;
  haptic: 'light' | 'medium' | 'success';
};

const SPECS: Record<Tier, RevealSpec> = {
  basic:    { durationMs: 600,  sparkle: true, glowRing: false, rays: false, rayColor: null, confetti: false, haptic: 'light' },
  rare:     { durationMs: 900,  sparkle: true, glowRing: true,  rays: false, rayColor: null, confetti: false, haptic: 'medium' },
  premium:  { durationMs: 1200, sparkle: true, glowRing: true,  rays: true,  rayColor: TIER_META.premium.badgeBg, confetti: false, haptic: 'medium' },
  prestige: { durationMs: 1500, sparkle: true, glowRing: true,  rays: true,  rayColor: TIER_META.prestige.badgeBg, confetti: true, haptic: 'success' },
};

export function revealSpec(tier: Tier): RevealSpec {
  return SPECS[tier];
}

// "Wear it" after buying: the saved outfit gains only the bought item (items
// merely being tried on stay unsaved); the closet preview gains it too.
export function wearBoughtItem(
  saved: EquippedMap,
  fitting: EquippedMap,
  item: StoreItem
): { save: EquippedMap; fitting: EquippedMap } {
  return { save: applyEquip(saved, item), fitting: applyEquip(fitting, item) };
}

// While the reveal plays, any tap (card or backdrop) just skips to the end, so a
// tap meant to hurry it can't land on a still-invisible button or close it
// before the item shows. Once settled, the backdrop closes it as usual.
export function revealTap(settled: boolean, where: 'backdrop' | 'card'): 'skip' | 'close' | 'none' {
  if (!settled) return 'skip';
  return where === 'backdrop' ? 'close' : 'none';
}
