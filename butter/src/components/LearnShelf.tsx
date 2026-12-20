import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import CardDeckSheet from './CardDeckSheet';
import { LESSON_DECKS, LessonDeck } from '../constants/investContent';
import { useExpenseStore } from '../store/useExpenseStore';
import { LESSON_REWARD } from '../lib/investMath';
import { colors, radius, fonts, cardShadow } from '../constants/theme';

// v1.9.0 Invest: the Learn shelf. Any deck can be replayed; finishing one the
// first time pays LESSON_REWARD coins (finishLessonDeck returns what it paid).

type Props = { onRewarded?: (coins: number) => void };

export default function LearnShelf({ onRewarded }: Props) {
  const { investState, finishLessonDeck } = useExpenseStore();
  const [open, setOpen] = useState<LessonDeck | null>(null);

  const finish = () => {
    if (!open) return;
    const paid = finishLessonDeck(open.id);
    setOpen(null);
    if (paid > 0) onRewarded?.(paid);
  };

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {LESSON_DECKS.map(d => {
          const done = investState.decks_done.includes(d.id);
          return (
            <Pressable key={d.id} style={styles.deck} onPress={() => setOpen(d)} accessibilityLabel={`deck-${d.id}`}>
              <Text style={styles.deckEmoji}>{d.emoji}</Text>
              <Text style={styles.deckTitle} numberOfLines={2}>{d.title}</Text>
              <Text style={[styles.deckMeta, done && styles.deckDone]}>
                {done ? '✓ Finished' : `${d.cards.length} cards · +${LESSON_REWARD} 🪙`}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <CardDeckSheet
        cards={open?.cards ?? []}
        visible={open !== null}
        onFinish={finish}
        onClose={() => setOpen(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: 12, paddingVertical: 4, paddingRight: 8 },
  deck: { width: 148, backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: 14, ...cardShadow },
  deckEmoji: { fontSize: 28, marginBottom: 6 },
  deckTitle: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.textBrown, minHeight: 38 },
  deckMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.textSoft, marginTop: 6 },
  deckDone: { color: colors.textBrown, fontFamily: fonts.bodyBold },
});
