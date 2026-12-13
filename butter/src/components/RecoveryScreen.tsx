import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { getUnreadableRaw, startFresh, restoreFromUnreadable } from '../db/queries';
import { parseBackup } from '../lib/backup';
import { writeAndShare, pickAndReadText } from '../lib/fileio';
import { todayISO } from '../lib/date';
import { Alert } from '../lib/dialog';
import { colors, radius, fonts, cardShadow } from '../constants/theme';

// v1.8.0: shown INSTEAD of the app when the stored data can't be read. Nothing is
// written to storage until the user picks Restore or Start fresh — the data layer
// blocks every save while in this state (see getStorageStatus in queries.web.ts).
export default function RecoveryScreen({ onResolved }: { onResolved: () => void }) {
  const [busy, setBusy] = useState(false);
  const stamp = () => todayISO().replace(/-/g, '');

  const download = async () => {
    try {
      await writeAndShare(`butter-unreadable-${stamp()}.txt`, getUnreadableRaw() ?? '', 'text/plain');
    } catch (e: any) {
      Alert.alert('Download failed', e?.message ?? 'Something went wrong.');
    }
  };

  const restore = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const picked = await pickAndReadText(['application/json']);
      if (!picked) return; // cancelled
      const snap = parseBackup(picked.text); // throws a readable message on a bad file
      restoreFromUnreadable(snap);
      onResolved();
    } catch (e: any) {
      Alert.alert("Couldn't restore", e?.message ?? 'The file could not be read.');
    } finally {
      setBusy(false);
    }
  };

  const confirmStartFresh = () => {
    Alert.alert(
      'Start fresh?',
      "This clears the data Butter couldn't read. Download it first if you might want it back.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start fresh',
          style: 'destructive',
          onPress: () => {
            startFresh();
            onResolved();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.emoji}>🧈</Text>
        <Text style={styles.title}>Butter couldn't read your saved data.</Text>
        <Text style={styles.subtitle}>Nothing has been changed yet.</Text>

        <Option
          title="Download it"
          caption="Saves the unreadable data as a file, so it can be repaired later."
          onPress={download}
        />
        <Option
          title="Restore a backup"
          caption="Pick a Butter JSON backup and load it."
          onPress={restore}
          disabled={busy}
        />
        <Option
          title="Start fresh"
          caption="Clears it and starts again."
          onPress={confirmStartFresh}
        />
      </ScrollView>
    </View>
  );
}

function Option({
  title, caption, onPress, disabled = false,
}: {
  title: string;
  caption: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.option, pressed && styles.optionPressed, disabled && styles.optionDisabled]}
    >
      <Text style={styles.optionTitle}>{title}</Text>
      <Text style={styles.optionCaption}>{caption}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgCream },
  body: { padding: 24, paddingTop: 56, maxWidth: 480, width: '100%', alignSelf: 'center' },
  emoji: { fontSize: 44, textAlign: 'center', marginBottom: 8 },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.textBrown, textAlign: 'center' },
  subtitle: {
    fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textSoft,
    textAlign: 'center', marginTop: 4, marginBottom: 24,
  },
  option: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: 16,
    marginBottom: 12,
    ...cardShadow,
  },
  optionPressed: { opacity: 0.85 },
  optionDisabled: { opacity: 0.5 },
  optionTitle: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.textBrown },
  optionCaption: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, marginTop: 2 },
});
