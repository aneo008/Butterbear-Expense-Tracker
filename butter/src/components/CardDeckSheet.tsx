import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { Card } from '../constants/investContent';
import { colors, radius, fonts, cardShadow } from '../constants/theme';

// v1.9.0 Invest: a Butter-narrated deck of cards (the Invest tour and lesson
// decks). Same look as TutorialSheet, which is left untouched. `onFinish` fires
// only when the last card's button is pressed (a lesson counts as finished);
// `onClose` fires on Skip / back gesture.

type Props = {
  cards: Card[];
  visible: boolean;
  onFinish: () => void;
  onClose: () => void;
  finishLabel?: string;
};

export default function CardDeckSheet({ cards, visible, onFinish, onClose, finishLabel = 'Done' }: Props) {
  const [idx, setIdx] = useState(0);

  // Start from the first card every time the deck opens.
  useEffect(() => { if (visible) setIdx(0); }, [visible]);

  if (!visible || cards.length === 0) return null;
  const card = cards[Math.min(idx, cards.length - 1)];
  const last = idx >= cards.length - 1;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      {/* Plain View overlay: a stray tap outside must not end the deck. */}
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.emoji}>{card.emoji}</Text>
          <Text style={styles.title}>{card.title}</Text>
          <Text style={styles.body}>{card.body}</Text>

          <View style={styles.dots}>
            {cards.map((_, i) => (
              <View key={i} style={[styles.dot, i === idx && styles.dotActive]} />
            ))}
          </View>

          <View style={styles.buttons}>
            {idx > 0 ? (
              <Pressable style={styles.ghostBtn} onPress={() => setIdx(i => i - 1)} accessibilityLabel="deck-back">
                <Text style={styles.ghostText}>Back</Text>
              </Pressable>
            ) : (
              <Pressable style={styles.ghostBtn} onPress={onClose} accessibilityLabel="deck-skip">
                <Text style={styles.ghostText}>Skip</Text>
              </Pressable>
            )}
            <Pressable
              style={styles.button}
              onPress={() => (last ? onFinish() : setIdx(i => i + 1))}
              accessibilityLabel="deck-next"
            >
              <Text style={styles.buttonText}>{last ? finishLabel : 'Next'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#00000055', alignItems: 'center', justifyContent: 'center', padding: 32 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: 28, alignItems: 'center', maxWidth: 340, width: '100%', ...cardShadow },
  emoji: { fontSize: 44, marginBottom: 8 },
  title: { fontSize: 20, fontFamily: fonts.display, color: colors.textBrown, marginBottom: 8, textAlign: 'center' },
  body: { fontSize: 15, fontFamily: fonts.body, color: colors.textSoft, textAlign: 'center', lineHeight: 22, marginBottom: 16, minHeight: 88 },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 18 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E3C49A' },
  dotActive: { backgroundColor: colors.textBrown },
  buttons: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  ghostBtn: { paddingHorizontal: 20, paddingVertical: 12 },
  ghostText: { fontSize: 15, fontFamily: fonts.bodyMedium, color: colors.textSoft },
  button: { backgroundColor: colors.butter, borderRadius: radius.pill, paddingHorizontal: 32, paddingVertical: 12 },
  buttonText: { fontSize: 16, fontFamily: fonts.bodyBold, color: colors.textBrown },
});
