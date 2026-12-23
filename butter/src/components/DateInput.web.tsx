/// <reference lib="dom" />
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors } from '../constants/theme';

type Props = {
  value: string | null; // YYYY-MM-DD
  onChange: (iso: string | null) => void;
  optional?: boolean; // shows Clear and allows null
  min?: string;
  label: string; // for screen readers
};

// v1.9.4: unlike DateField (expense dates, never in the future), trip dates can be ahead.
export default function DateInput({ value, onChange, optional = false, min, label }: Props) {
  return (
    <View style={styles.row}>
      {React.createElement('input', {
        type: 'date',
        'aria-label': label,
        value: value ?? '',
        min,
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
          if (e.target.value) onChange(e.target.value);
          else if (optional) onChange(null);
        },
        style: {
          fontSize: 16, // below 16 iOS zooms the page on focus
          color: colors.textBrown,
          border: `1px solid ${colors.bearBody}`,
          borderRadius: 14,
          padding: '10px 12px',
          background: '#fff',
          fontFamily: 'inherit',
          minWidth: 160,
        },
      })}
      {optional && value !== null && (
        <Pressable onPress={() => onChange(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Clear ${label}`}>
          <Text style={styles.clear}>Clear</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  clear: { fontSize: 14, color: colors.textSoft, fontWeight: '600' },
});
