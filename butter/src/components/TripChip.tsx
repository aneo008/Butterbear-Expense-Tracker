import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, ScrollView } from 'react-native';
import { Trip } from '../db/queries';
import * as Haptics from '../lib/haptics';
import { formatDateRange } from '../lib/date';
import { colors, radius } from '../constants/theme';

type Props = {
  trips: Trip[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onCreate: () => void;
  includeFinished: boolean; // true when editing, so an old expense can join a past trip
};

const soonestFirst = (a: Trip, b: Trip) => a.start_date.localeCompare(b.start_date);

/** v1.9.4: which trip this expense belongs to. One tap adds or removes it; ▾ picks another. */
export default function TripChip({ trips, selectedId, onSelect, onCreate, includeFinished }: Props) {
  const [listOpen, setListOpen] = useState(false);

  const on = trips.filter(t => t.status === 'on');
  const planned = trips.filter(t => t.status === 'planned').sort(soonestFirst);
  const finished = includeFinished ? trips.filter(t => t.status === 'finished') : [];
  const choices = [...on, ...planned, ...finished];
  const shown = choices.find(t => t.id === selectedId) ?? choices[0] ?? null;
  const active = shown !== null && shown.id === selectedId;

  const tap = (then: () => void) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setListOpen(false);
    then();
  };

  if (!shown) {
    return (
      <View style={styles.row}>
        <Pressable style={[styles.chip, styles.dashed]} onPress={() => tap(onCreate)} accessibilityRole="button" accessibilityLabel="Add a trip">
          <Text style={styles.text}>✈️ Trip</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <Pressable
        style={[styles.chip, active && styles.chipActive]}
        onPress={() => tap(() => onSelect(active ? null : shown.id))}
        accessibilityRole="switch"
        aria-checked={active}
        accessibilityLabel={`Trip: ${shown.name}`}
      >
        <Text style={[styles.text, active && styles.textActive]} numberOfLines={1}>✈️ {shown.name}</Text>
      </Pressable>
      {choices.length > 1 && (
        <Pressable
          style={styles.more}
          onPress={() => tap(() => setListOpen(true))}
          accessibilityRole="button"
          accessibilityLabel="Choose another trip"
        >
          <Text style={styles.text}>▾</Text>
        </Pressable>
      )}

      <Modal visible={listOpen} transparent animationType="fade" onRequestClose={() => setListOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setListOpen(false)} accessibilityLabel="Close trip list">
          <View style={styles.card}>
            <ScrollView>
              {choices.map(t => (
                <Pressable key={t.id} style={styles.option} onPress={() => tap(() => onSelect(t.id))} accessibilityRole="button">
                  <Text style={[styles.optionName, t.id === selectedId && styles.textActive]}>
                    {t.name}{t.id === selectedId ? ' ✓' : ''}
                  </Text>
                  <Text style={styles.optionDates}>{formatDateRange(t.start_date, t.end_date, true)}</Text>
                </Pressable>
              ))}
              <Pressable style={styles.option} onPress={() => tap(onCreate)} accessibilityRole="button">
                <Text style={styles.optionName}>+ New trip</Text>
              </Pressable>
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingBottom: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.lg, flexShrink: 1,
    backgroundColor: colors.bgCard, borderWidth: 1.5, borderColor: colors.bearBody,
  },
  chipActive: { backgroundColor: colors.mint, borderColor: colors.mint },
  dashed: { borderStyle: 'dashed', borderColor: colors.bearShadow },
  more: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.lg,
    backgroundColor: colors.bgCard, borderWidth: 1.5, borderColor: colors.bearBody,
  },
  text: { fontSize: 13, color: colors.textBrown, fontWeight: '500' },
  textActive: { fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: '#00000055', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: {
    width: '100%', maxWidth: 340, maxHeight: '70%', padding: 10,
    borderRadius: radius.lg, backgroundColor: colors.bgCream,
  },
  option: { paddingHorizontal: 14, paddingVertical: 12 },
  optionName: { fontSize: 16, color: colors.textBrown, fontWeight: '500' },
  optionDates: { fontSize: 12, color: colors.textSoft, marginTop: 2 },
});
