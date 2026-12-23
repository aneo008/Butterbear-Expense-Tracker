import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { useExpenseStore } from '../store/useExpenseStore';
import { getMeta, setMeta } from '../db/queries';
import { TripFields } from '../db/types';
import { addDaysISO, todayISO } from '../lib/date';
import { TripPrompt, tripPrompt } from '../lib/tripMath';
import { FINISH_ASKED_KEY, getStartAsked, markStartAsked, turnOnTrip } from '../lib/tripActions';
import { colors, radius, fonts, cardShadow } from '../constants/theme';
import DateInput from './DateInput';
import TripSheet, { TripSheetRequest } from './TripSheet';

// v1.9.4: launch reminder to turn a trip on when it starts, or finish it once it has
// ended. It only asks; nothing changes until the user answers.

type Props = { onSettled: () => void }; // launch-popup chaining, same contract as DueReminderSheet

const nextPrompt = (): TripPrompt | null =>
  tripPrompt(useExpenseStore.getState().trips, todayISO(), getStartAsked(), getMeta(FINISH_ASKED_KEY));

export default function TripPromptSheet({ onSettled }: Props) {
  const setTripStatus = useExpenseStore(s => s.setTripStatus);
  const updateTrip = useExpenseStore(s => s.updateTrip);
  const [prompt, setPrompt] = useState<TripPrompt | null>(null);
  const [newEnd, setNewEnd] = useState<string | null>(null); // set = picking a new end date
  const [rateRequest, setRateRequest] = useState<TripSheetRequest | null>(null);

  // One answer can lead straight to the next question (Japan ended, Korea starts today).
  const advance = () => {
    const next = nextPrompt();
    setNewEnd(null);
    setPrompt(next);
    if (!next) onSettled();
  };

  useEffect(() => {
    if (!nextPrompt()) { onSettled(); return; }
    const t = setTimeout(advance, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (rateRequest) {
    return <TripSheet request={rateRequest} onClose={() => { setRateRequest(null); advance(); }} />;
  }
  if (!prompt) return null;

  const { kind, trip, switchFrom } = prompt;
  const today = todayISO();

  const dismiss = () => {
    if (kind === 'start') markStartAsked(trip.id, true);
    else setMeta(FINISH_ASKED_KEY, today);
    advance();
  };

  const turnOn = () => {
    turnOnTrip(trip.id);
    if (trip.rate === null) {
      setPrompt(null);
      setRateRequest({ editing: trip, focusRate: true });
    } else {
      advance();
    }
  };

  const finish = () => {
    setTripStatus(trip.id, 'finished');
    setMeta(FINISH_ASKED_KEY, today); // once a day at most, even if it's reopened
    advance();
  };

  const keepTravelling = (end: string | null) => {
    const fields: TripFields = {
      name: trip.name, start_date: trip.start_date, end_date: end, currency: trip.currency, rate: trip.rate,
    };
    updateTrip(trip.id, fields, false);
    dismiss();
  };

  const button = (text: string, onPress: () => void, primary = false) => (
    <Pressable style={primary ? styles.primary : styles.plain} onPress={onPress} accessibilityRole="button">
      <Text style={primary ? styles.primaryText : styles.plainText}>{text}</Text>
    </Pressable>
  );

  const started = trip.start_date === today ? 'starts today' : 'has started';

  return (
    <Modal transparent animationType="fade" visible onRequestClose={dismiss}>
      <Pressable style={styles.overlay} onPress={dismiss} accessible={false}>
        <Pressable style={styles.card} onPress={() => {}} accessible={false}>
          <Text style={styles.emoji}>✈️</Text>
          {kind === 'start' ? (
            <>
              <Text style={styles.title}>{trip.name} {started}</Text>
              <Text style={styles.message}>
                {switchFrom ? `Switch from ${switchFrom.name}?` : 'Turn on travel mode?'}
              </Text>
              {button(switchFrom ? 'Switch' : 'Turn on', turnOn, true)}
              {button('Not now', dismiss)}
            </>
          ) : newEnd === null ? (
            <>
              <Text style={styles.title}>Welcome back!</Text>
              <Text style={styles.message}>Finish {trip.name}?</Text>
              {button('Finish', finish, true)}
              {button('Still travelling', () => setNewEnd(addDaysISO(today, 1)))}
            </>
          ) : (
            <>
              <Text style={styles.title}>Still travelling</Text>
              <Text style={styles.message}>When does {trip.name} end now?</Text>
              <DateInput label="New end date" value={newEnd} min={today} onChange={iso => iso && setNewEnd(iso)} />
              {button('Save date', () => newEnd >= today && keepTravelling(newEnd), true)}
              {button('No end date', () => keepTravelling(null))}
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#00000055', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: {
    backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: 24,
    alignItems: 'center', width: '100%', maxWidth: 360, ...cardShadow,
  },
  emoji: { fontSize: 36 },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.textBrown, marginTop: 2, textAlign: 'center' },
  message: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textSoft, marginTop: 6, marginBottom: 12, textAlign: 'center' },
  primary: { backgroundColor: colors.butter, borderRadius: radius.pill, paddingHorizontal: 36, paddingVertical: 11, marginTop: 8 },
  primaryText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textBrown },
  plain: { paddingHorizontal: 24, paddingVertical: 11, marginTop: 4 },
  plainText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textSoft },
});
