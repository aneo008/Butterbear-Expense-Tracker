import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useExpenseStore } from '../store/useExpenseStore';
import { Trip, foreignEntryCount, getExpensesForTrip } from '../db/queries';
import { TripFields } from '../db/types';
import { Alert } from '../lib/dialog';
import * as Haptics from '../lib/haptics';
import { todayISO } from '../lib/date';
import { HOME_CURRENCY, parseRate, rateAsText, toSgd } from '../lib/tripMath';
import { confirmSwitch, markStartAsked, turnOnTrip } from '../lib/tripActions';
import { TRIP_CURRENCIES } from '../constants/tripCurrencies';
import { colors, radius } from '../constants/theme';
import DateInput from './DateInput';

// v1.9.4: create, edit or delete a trip. It has no Modal of its own, so it can be a
// page inside the add-expense sheet (keeping what was typed there) or in TripSheet.

type Props = {
  editing: Trip | null; // null = new trip
  focusRate?: boolean;  // only ask for the exchange rate (needs `editing`)
  onDone: (tripId: string | null) => void; // null = cancelled or deleted
};

type Direction = 'perSgd' | 'perForeign';

export default function TripForm({ editing, focusRate = false, onDone }: Props) {
  const addTrip = useExpenseStore(s => s.addTrip);
  const updateTrip = useExpenseStore(s => s.updateTrip);
  const deleteTrip = useExpenseStore(s => s.deleteTrip);

  const today = todayISO();
  const savedRateText = editing?.rate != null && editing.currency !== HOME_CURRENCY ? rateAsText(editing.rate, 'perSgd') : '';

  const [name, setName] = useState(editing?.name ?? '');
  const [start, setStart] = useState(editing?.start_date ?? today);
  const [end, setEnd] = useState<string | null>(editing?.end_date ?? null);
  const [currency, setCurrency] = useState(editing?.currency ?? HOME_CURRENCY);
  const [otherOpen, setOtherOpen] = useState(
    editing !== null && !TRIP_CURRENCIES.some(c => c.code === editing.currency)
  );
  const [rateText, setRateText] = useState(savedRateText);
  const [rateTouched, setRateTouched] = useState(false); // typed in, or cleared with the currency
  const [direction, setDirection] = useState<Direction>('perSgd');
  // null = follow the dates (on while the trip is under way) until the user picks.
  const [turnOnChoice, setTurnOnChoice] = useState<boolean | null>(null);

  const foreignCount = editing ? foreignEntryCount(editing.id) : 0;
  const currencyLocked = foreignCount > 0;
  const isForeign = currency !== HOME_CURRENCY;
  const turnOn = turnOnChoice ?? (start <= today && (end === null || end >= today));

  // An untouched rate keeps its full precision rather than the rounded text.
  const rateUntouched = editing !== null && !rateTouched;
  const rateBlank = rateText.trim() === '';
  const rate = !isForeign ? 1 : rateUntouched ? editing.rate : parseRate(rateText, direction);

  const nameOk = name.trim() !== '';
  const datesOk = end === null || end >= start;
  const currencyOk = /^[A-Z]{3}$/.test(currency);
  // Once amounts are saved in the currency they need a rate, so it can't be blanked.
  const rateOk = !isForeign || (rateBlank && !currencyLocked) || rate !== null;
  const canSave = focusRate ? rate !== null : nameOk && datesOk && currencyOk && rateOk;

  const flipDirection = () => {
    // A saved rate is shown the other way round; digits just typed stay, since
    // flipping is how a rate entered the wrong way round gets fixed.
    const next: Direction = direction === 'perSgd' ? 'perForeign' : 'perSgd';
    if (rateUntouched && editing.rate !== null) setRateText(rateAsText(editing.rate, next));
    setDirection(next);
  };

  const changeRate = (text: string) => {
    setRateText(text);
    setRateTouched(true);
  };

  const pickCurrency = (code: string) => {
    if (code === currency) return;
    setCurrency(code);
    changeRate('');
  };

  const finish = (id: string | null) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onDone(id);
  };

  const save = () => {
    if (!canSave) return;
    const fields: TripFields = { name: name.trim(), start_date: start, end_date: end, currency, rate };

    if (!editing) {
      const create = () => {
        const id = addTrip({ ...fields, status: 'planned' });
        markStartAsked(id, start <= today);
        if (turnOn) turnOnTrip(id);
        finish(id);
      };
      if (turnOn) confirmSwitch(fields.name, null, create);
      else create();
      return;
    }

    const apply = (recalc: boolean) => {
      updateTrip(editing.id, fields, recalc);
      if (start !== editing.start_date) markStartAsked(editing.id, start <= today);
      finish(editing.id);
    };
    if (foreignCount > 0 && rate !== null && rate !== editing.rate) {
      Alert.alert(
        `Update the ${foreignCount} already logged too?`,
        `${foreignCount === 1 ? 'One expense was' : `${foreignCount} expenses were`} converted at the old rate.`,
        [
          { text: 'Update all', onPress: () => apply(true) },
          { text: 'Only new ones', onPress: () => apply(false) },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    } else {
      apply(false);
    }
  };

  const confirmDelete = () => {
    if (!editing) return;
    const n = getExpensesForTrip(editing.id).length;
    Alert.alert(
      `Delete ${editing.name}?`,
      n === 0
        ? 'Nothing has been logged to it.'
        : `Its ${n} ${n === 1 ? 'expense stays and goes back into its normal month' : 'expenses stay and go back into their normal months'}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete trip', style: 'destructive', onPress: () => { deleteTrip(editing.id); onDone(null); } },
      ]
    );
  };

  const example = rate !== null && isForeign
    ? `${currency} 1,000 ≈ SGD ${toSgd(1000, rate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : null;
  const code = currencyOk ? currency : '…';

  const rateSection = isForeign && (
    <>
      <Text style={styles.label}>Exchange rate</Text>
      <View style={styles.rateRow}>
        <Text style={styles.rateText}>1 {direction === 'perSgd' ? 'SGD' : code} =</Text>
        <TextInput
          accessibilityLabel="Exchange rate"
          style={[styles.input, styles.rateInput]}
          value={rateText}
          onChangeText={changeRate}
          placeholder="0.00"
          placeholderTextColor="#BCAF9C"
          keyboardType="decimal-pad"
          inputMode="decimal"
          autoFocus={focusRate}
        />
        <Text style={styles.rateText}>{direction === 'perSgd' ? code : 'SGD'}</Text>
        <Pressable onPress={flipDirection} style={styles.flip} accessibilityRole="button" accessibilityLabel="Type the rate the other way round">
          <Text style={styles.flipText}>⇄</Text>
        </Pressable>
      </View>
      <Text style={[styles.hint, !rateOk && styles.hintWarn]}>
        {!rateOk ? 'The rate needs to be a number above zero.'
          : example ?? (focusRate ? 'Until you add one, you can log in SGD.' : 'You can add this later.')}
      </Text>
    </>
  );

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Pressable onPress={() => onDone(null)} style={styles.headerBtn} accessibilityRole="button">
          <Text style={styles.cancelText}>{focusRate ? 'Later' : 'Cancel'}</Text>
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {focusRate ? `${editing?.name} rate` : editing ? 'Edit Trip' : 'New Trip'}
        </Text>
        <Pressable
          onPress={save}
          disabled={!canSave}
          accessibilityRole="button"
          accessibilityLabel="Save trip"
          style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
        >
          <Text style={[styles.saveText, !canSave && styles.saveTextDisabled]}>Save</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {focusRate ? rateSection : (
          <>
            <Text style={styles.label}>Name</Text>
            <TextInput
              accessibilityLabel="Trip name"
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Japan"
              placeholderTextColor="#BCAF9C"
              maxLength={24}
            />

            <Text style={styles.label}>Starts</Text>
            <DateInput label="Start date" value={start} onChange={iso => iso && setStart(iso)} />
            <Text style={styles.hint}>The whole trip counts in the year it starts.</Text>

            <Text style={styles.label}>Ends (optional)</Text>
            <DateInput label="End date" value={end} onChange={setEnd} optional min={start} />
            {!datesOk && <Text style={[styles.hint, styles.hintWarn]}>The end date is before the start date.</Text>}

            <Text style={styles.label}>Currency</Text>
            {currencyLocked ? (
              <Text style={styles.locked}>
                {currency}. It can’t change now that expenses are logged in {currency}.
              </Text>
            ) : (
              <>
                <View style={styles.chips}>
                  {TRIP_CURRENCIES.map(c => {
                    const active = !otherOpen && currency === c.code;
                    return (
                      <Pressable
                        key={c.code}
                        accessibilityRole="button"
                        accessibilityLabel={c.name}
                        onPress={() => { setOtherOpen(false); pickCurrency(c.code); }}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.code}</Text>
                      </Pressable>
                    );
                  })}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => { if (!otherOpen) { setOtherOpen(true); pickCurrency(''); } }}
                    style={[styles.chip, otherOpen && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, otherOpen && styles.chipTextActive]}>Other…</Text>
                  </Pressable>
                </View>
                {otherOpen && (
                  <TextInput
                    accessibilityLabel="Currency code"
                    style={[styles.input, styles.otherInput]}
                    value={currency}
                    onChangeText={t => pickCurrency(t.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3))}
                    placeholder="3-letter code, e.g. SEK"
                    placeholderTextColor="#BCAF9C"
                    autoCapitalize="characters"
                    autoCorrect={false}
                  />
                )}
              </>
            )}
            {rateSection}

            {!editing && (
              <Pressable
                onPress={() => setTurnOnChoice(!turnOn)}
                style={styles.toggleRow}
                accessibilityRole="switch"
                aria-checked={turnOn}
                accessibilityLabel="Turn on now"
              >
                <View style={styles.toggleMid}>
                  <Text style={styles.toggleTitle}>Turn on now</Text>
                  <Text style={styles.hint}>New expenses go to this trip until you finish it.</Text>
                </View>
                <View style={[styles.track, turnOn && styles.trackOn]}>
                  <View style={[styles.knob, turnOn && styles.knobOn]} />
                </View>
              </Pressable>
            )}

            {editing && (
              <Pressable onPress={confirmDelete} style={styles.deleteBtn} accessibilityRole="button">
                <Text style={styles.deleteText}>Delete trip</Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgCream },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8,
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline,
  },
  headerBtn: { padding: 4, minWidth: 60 },
  cancelText: { fontSize: 16, color: colors.textSoft },
  title: { fontSize: 17, fontWeight: '600', color: colors.textBrown, flexShrink: 1 },
  saveBtn: {
    backgroundColor: colors.butter, borderRadius: radius.lg, paddingHorizontal: 18, paddingVertical: 6,
    minWidth: 60, alignItems: 'center',
  },
  saveBtnDisabled: { backgroundColor: '#E3D5BE' },
  saveText: { fontSize: 16, fontWeight: '700', color: colors.textBrown },
  saveTextDisabled: { color: colors.textSoft },

  body: { paddingHorizontal: 20, paddingBottom: 40 },
  label: { fontSize: 13, color: colors.textSoft, fontWeight: '600', marginTop: 20, marginBottom: 8 },
  input: {
    paddingVertical: 12, paddingHorizontal: 14, backgroundColor: colors.bgCard, borderRadius: 14,
    borderWidth: 1, borderColor: colors.bearBody, fontSize: 16, color: colors.textBrown,
  },
  hint: { fontSize: 13, color: colors.textSoft, marginTop: 6 },
  hintWarn: { color: colors.downText },
  locked: { fontSize: 15, color: colors.textBrown, lineHeight: 21 },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.md,
    backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.bearBody,
  },
  chipActive: { backgroundColor: colors.butter, borderColor: colors.butter },
  chipText: { fontSize: 13, color: colors.textBrown, fontWeight: '500' },
  chipTextActive: { fontWeight: '700' },
  otherInput: { marginTop: 10 },

  rateRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rateText: { fontSize: 16, color: colors.textBrown, fontWeight: '600' },
  rateInput: { flex: 1, minWidth: 0 },
  flip: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.bearBody,
  },
  flipText: { fontSize: 18, color: colors.textBrown },

  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24 },
  toggleMid: { flex: 1 },
  toggleTitle: { fontSize: 16, fontWeight: '600', color: colors.textBrown },
  track: { width: 48, height: 28, borderRadius: 14, padding: 3, backgroundColor: '#E3D5BE' },
  trackOn: { backgroundColor: colors.butter },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.bgCard },
  knobOn: { transform: [{ translateX: 20 }] },

  deleteBtn: { alignItems: 'center', paddingVertical: 14, marginTop: 28 },
  deleteText: { fontSize: 15, color: colors.warnSoft, fontWeight: '600' },
});
