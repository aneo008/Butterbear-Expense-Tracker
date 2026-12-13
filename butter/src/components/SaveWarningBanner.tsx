import React, { useSyncExternalStore } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { getSaveHealthy, onSaveHealthChange } from '../db/queries';
import { exportBackupFile } from '../lib/exportBackup';
import { Alert } from '../lib/dialog';
import { colors, fonts } from '../constants/theme';

// v1.8.0: pinned warning shown while saves are failing (storage full or blocked).
// A banner rather than a popup, so repeated failed saves can never stack up; it
// disappears by itself after the next save that reaches storage.
export default function SaveWarningBanner() {
  const healthy = useSyncExternalStore(onSaveHealthChange, getSaveHealthy);
  if (healthy) return null;

  const onExport = () => {
    exportBackupFile().catch((e: any) =>
      Alert.alert('Export failed', e?.message ?? 'Something went wrong.')
    );
  };

  return (
    <View style={styles.bar} accessibilityRole="alert">
      <Text style={styles.text}>
        Butter couldn't save your last change — your browser's storage may be full or blocked.
      </Text>
      <Pressable onPress={onExport} style={styles.btn} hitSlop={8} accessibilityRole="button">
        <Text style={styles.btnText}>Export a backup</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.warnSoft,
    paddingTop: 12,
    paddingBottom: 8,
    paddingHorizontal: 16,
  },
  text: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textBrown },
  btn: {
    backgroundColor: colors.bgCream,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  btnText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textBrown },
});
