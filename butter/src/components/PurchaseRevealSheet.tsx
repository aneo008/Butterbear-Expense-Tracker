import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, Animated, Easing, Platform } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { StoreItem, TIER_META, itemThumbSvg } from '../constants/storeItems';
import { revealSpec, revealTap } from '../lib/reveal';
import * as Haptics from '../lib/haptics';
import ConfettiBurst from './ConfettiBurst';
import { colors, radius, fonts, cardShadow } from '../constants/theme';

// "It's yours!" — the moment after a purchase. Build-up → impact → reveal → calm:
// a glow fades in, the item pops in (50% → 108% → 100%), then the words and
// buttons settle. Rarer items get a glow ring, rotating light rays and (prestige)
// confetti, and take longer (see lib/reveal.ts). Tap the card to skip to the end.

type Props = {
  item: StoreItem | null; // null = hidden
  onWear: () => void;
  onClose: () => void;
};

const NATIVE = Platform.OS !== 'web';
const TILE = 120;
const RAYS = 12;

// Four soft four-point twinkles around the tile.
const star = (x: number, y: number, r: number) =>
  `<path d="M${x},${y - r} Q${x},${y} ${x + r},${y} Q${x},${y} ${x},${y + r} Q${x},${y} ${x - r},${y} Q${x},${y} ${x},${y - r} Z" fill="#F5C45E"/>`;
const SPARKLES = `<svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg">${star(38, 40, 9)}${star(186, 58, 7)}${star(30, 150, 6)}${star(180, 160, 9)}</svg>`;

function raysSvg(color: string): string {
  const wedges = Array.from({ length: RAYS }, (_, i) => {
    const a0 = (i / RAYS) * Math.PI * 2;
    const a1 = a0 + Math.PI / RAYS;
    const p = (a: number) => `${(100 + Math.cos(a) * 100).toFixed(1)},${(100 + Math.sin(a) * 100).toFixed(1)}`;
    return `<polygon points="100,100 ${p(a0)} ${p(a1)}" fill="${color}"/>`;
  }).join('');
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><g opacity="0.35">${wedges}</g></svg>`;
}

export default function PurchaseRevealSheet({ item, onWear, onClose }: Props) {
  const t = useRef(new Animated.Value(0)).current;      // 0 → 1 over the reveal
  const spin = useRef(new Animated.Value(0)).current;   // ray rotation loop
  const [confettiKey, setConfettiKey] = useState(0);
  const [settled, setSettled] = useState(false);       // reveal finished → buttons live
  const impactDone = useRef(false);

  useEffect(() => {
    if (!item) return;
    const spec = revealSpec(item.tier);
    t.setValue(0);
    spin.setValue(0);
    impactDone.current = false;
    setSettled(false);
    const impactAt = spec.durationMs * 0.3;
    const impact = setTimeout(fireImpact, impactAt);
    Animated.timing(t, { toValue: 1, duration: spec.durationMs, easing: Easing.linear, useNativeDriver: NATIVE })
      .start(({ finished }) => { if (finished) setSettled(true); });
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: NATIVE })
    );
    if (spec.rays) loop.start();
    return () => { clearTimeout(impact); loop.stop(); t.stopAnimation(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  if (!item) return null;
  const spec = revealSpec(item.tier);
  const tier = TIER_META[item.tier];

  function fireImpact() {
    if (impactDone.current || !item) return;
    impactDone.current = true;
    const s = revealSpec(item.tier);
    if (s.confetti) setConfettiKey(k => k + 1);
    if (s.haptic === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.impactAsync(s.haptic === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  }

  // Tap anywhere on the card before it settles → jump to the end.
  function skip() {
    t.stopAnimation();
    t.setValue(1);
    fireImpact();
    setSettled(true);
  }
  function tap(where: 'backdrop' | 'card') {
    const action = revealTap(settled, where);
    if (action === 'skip') skip();
    else if (action === 'close') onClose();
  }

  const glowOpacity = t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] });
  const itemScale = t.interpolate({ inputRange: [0, 0.3, 0.65, 0.8, 1], outputRange: [0.5, 0.5, 1.08, 1, 1] });
  const itemOpacity = t.interpolate({ inputRange: [0, 0.3, 0.45, 1], outputRange: [0, 0, 1, 1] });
  const textOpacity = t.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0, 0, 1] });
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={() => tap('backdrop')}>
        <Pressable style={styles.card} onPress={() => tap('card')} accessibilityLabel="purchase-reveal">
          <View style={styles.stage}>
            {spec.rays && spec.rayColor && (
              <Animated.View pointerEvents="none" style={[styles.rays, { opacity: glowOpacity, transform: [{ rotate }] }]}>
                <SvgXml xml={raysSvg(spec.rayColor)} width="100%" height="100%" />
              </Animated.View>
            )}
            {spec.sparkle && (
              <Animated.View pointerEvents="none" style={[styles.sparkles, { opacity: textOpacity }]}>
                <SvgXml xml={SPARKLES} width="100%" height="100%" />
              </Animated.View>
            )}
            {spec.glowRing && (
              <Animated.View
                pointerEvents="none"
                style={[styles.ring, { backgroundColor: tier.badgeBg, opacity: Animated.multiply(glowOpacity, 0.35) }]}
              />
            )}
            <Animated.View style={[styles.tile, { backgroundColor: tier.tile, opacity: itemOpacity, transform: [{ scale: itemScale }] }]}>
              <SvgXml xml={itemThumbSvg(item)} width="100%" height="100%" />
            </Animated.View>
            {spec.confetti && <ConfettiBurst playKey={confettiKey} size={260} />}
          </View>

          {/* Buttons ignore touches until the reveal settles (invisible views still get taps). */}
          <Animated.View pointerEvents={settled ? 'auto' : 'none'} style={[styles.words, { opacity: textOpacity }]}>
            <View style={[styles.badge, { backgroundColor: tier.badgeBg }]}>
              <Text style={[styles.badgeText, { color: tier.badgeText }]}>{tier.label}</Text>
            </View>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.title}>It's yours! 🧸</Text>
            <View style={styles.actions}>
              <Pressable style={[styles.btn, styles.btnLater]} onPress={onClose} accessibilityLabel="reveal-later">
                <Text style={styles.btnLaterText}>Later</Text>
              </Pressable>
              <Pressable style={[styles.btn, styles.btnWear]} onPress={onWear} accessibilityLabel="reveal-wear">
                <Text style={styles.btnText}>Wear it</Text>
              </Pressable>
            </View>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#00000066', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: {
    backgroundColor: colors.bgCard, borderRadius: radius.xl, paddingVertical: 20, paddingHorizontal: 24,
    alignItems: 'center', width: '100%', maxWidth: 320, overflow: 'hidden', ...cardShadow,
  },
  stage: { width: 220, height: 200, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: 300, height: 300 },
  sparkles: { position: 'absolute', width: 220, height: 200 },
  ring: { position: 'absolute', width: TILE + 56, height: TILE + 56, borderRadius: (TILE + 56) / 2 },
  tile: { width: TILE, height: TILE, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: '#00000010' },
  words: { alignItems: 'center', alignSelf: 'stretch' },
  badge: { borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.bodyBold, fontSize: 10, letterSpacing: 0.3 },
  name: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.textBrown, marginTop: 8 },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.textBrown, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16, alignSelf: 'stretch' },
  btn: { flex: 1, paddingVertical: 11, borderRadius: radius.pill, alignItems: 'center' },
  btnLater: { backgroundColor: '#F3EDE3' },
  btnLaterText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSoft },
  btnWear: { backgroundColor: colors.butter },
  btnText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.textBrown },
});
