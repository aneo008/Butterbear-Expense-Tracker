import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { dateToISO, isoToDate, todayISO, formatDateLabel } from '../lib/date';
import { colors, radius } from '../constants/theme';

type Props = {
  value: string | null; // YYYY-MM-DD
  onChange: (iso: string | null) => void;
  optional?: boolean; // shows Clear and allows null
  min?: string;
  label: string; // for screen readers
};

// v1.9.4: unlike DateField (expense dates, never in the future), trip dates can be ahead.
export default function DateInput({ value, onChange, optional = false, min, label }: Props) {
  const [open, setOpen] = useState(false);
  const onPicked = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && picked) onChange(dateToISO(picked));
  };
  return (
    <View>
      <View style={styles.row}>
        <Pressable style={styles.field} onPress={() => setOpen(o => !o)} accessibilityRole="button" accessibilityLabel={label}>
          <Text style={styles.text}>{value ? formatDateLabel(value, true) : 'Not set'}</Text>
        </Pressable>
        {optional && value !== null && (
          <Pressable onPress={() => onChange(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Clear ${label}`}>
            <Text style={styles.clear}>Clear</Text>
          </Pressable>
        )}
      </View>
      {open && (
        <DateTimePicker
          value={isoToDate(value ?? min ?? todayISO())}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          minimumDate={min ? isoToDate(min) : undefined}
          onChange={onPicked}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  field: {
    backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.bearBody,
    borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 12, minWidth: 160,
  },
  text: { fontSize: 16, color: colors.textBrown },
  clear: { fontSize: 14, color: colors.textSoft, fontWeight: '600' },
});
