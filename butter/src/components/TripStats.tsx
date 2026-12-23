import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useExpenseStore } from '../store/useExpenseStore';
import { Trip, getExpensesForTrip } from '../db/queries';
import { formatDateRange, todayISO } from '../lib/date';
import { dedupeColors } from '../lib/colors';
import { HOME_CURRENCY, rateAsText, tripStats } from '../lib/tripMath';
import { confirmSwitch, turnOnTrip } from '../lib/tripActions';
import { colors, fonts, radius, cardShadow, softShadow } from '../constants/theme';
import CategoryDonut from './CategoryDonut';
import TripSheet, { TripSheetRequest } from './TripSheet';

// v1.9.4: the Trip view in Stats — one trip on its own, whatever months it crosses.

const FALLBACK_CAT = { name: 'Other', icon: '📦', color: colors.textSoft };
const STATE_LABEL: Record<Trip['status'], string> = { planned: 'Planned', on: 'On', finished: 'Finished' };
const money = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Props = { selectedTripId: string | null; onSelect: (id: string | null) => void };

export default function TripStats({ selectedTripId, onSelect }: Props) {
  const router = useRouter();
  const trips = useExpenseStore(s => s.trips);
  const categories = useExpenseStore(s => s.categories);
  const dataVersion = useExpenseStore(s => s.dataVersion);
  const setTripStatus = useExpenseStore(s => s.setTripStatus);
  const [request, setRequest] = useState<TripSheetRequest | null>(null);

  // The chosen trip, else the one that's on, else the most recent.
  const trip = trips.find(t => t.id === selectedTripId) ?? trips.find(t => t.status === 'on') ?? trips[0] ?? null;
  const today = todayISO();
  const stats = useMemo(
    () => (trip ? tripStats(trip, getExpensesForTrip(trip.id), today) : null),
    [trip, dataVersion, today]
  );

  const sheet = (
    <TripSheet
      request={request}
      onClose={id => {
        setRequest(null);
        if (id) onSelect(id);
      }}
    />
  );

  if (!trip || !stats) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>No trips yet ✈️</Text>
        <Text style={styles.emptyText}>
          Going somewhere? Make a trip and log to it. You’ll see what the whole trip cost here, without it
          changing your normal months.
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => setRequest({ editing: null })} accessibilityRole="button">
          <Text style={styles.primaryText}>New trip</Text>
        </TouchableOpacity>
        {sheet}
      </View>
    );
  }

  const turnOn = () => confirmSwitch(trip.name, trip.id, () => {
    turnOnTrip(trip.id);
    onSelect(trip.id);
    if (trip.rate === null) setRequest({ editing: trip, focusRate: true });
  });

  const catInfo = (id: string) => categories.find(c => c.id === id) ?? FALLBACK_CAT;
  const chartColors = dedupeColors(stats.breakdown.map(r => catInfo(r.category_id).color));

  return (
    <View style={styles.fill}>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
          {trips.map(t => {
            const active = t.id === trip.id;
            return (
              <TouchableOpacity key={t.id} onPress={() => onSelect(t.id)} style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{t.name}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity onPress={() => setRequest({ editing: null })} style={[styles.chip, styles.chipNew]} accessibilityRole="button">
            <Text style={styles.chipText}>+ New</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.headRow}>
            <Text style={styles.name}>✈️ {trip.name}</Text>
            <View style={[styles.state, trip.status === 'on' && styles.stateOn]}>
              <Text style={styles.stateText}>{STATE_LABEL[trip.status]}</Text>
            </View>
          </View>
          <Text style={styles.sub}>
            {formatDateRange(trip.start_date, trip.end_date, true)}
            {stats.days > 0 ? ` · ${stats.days} ${stats.days === 1 ? 'day' : 'days'}${trip.end_date === null ? ' so far' : ''}` : ''}
          </Text>

          <Text style={styles.total}>SGD {money(stats.total)}</Text>
          {stats.avgPerDay !== null && (
            <Text style={styles.sub}>SGD {money(stats.avgPerDay)} a day, everything included</Text>
          )}
          {stats.foreignTotal > 0 && (
            <Text style={styles.sub}>Includes {trip.currency} {money(stats.foreignTotal)}</Text>
          )}
          {trip.currency !== HOME_CURRENCY && (
            <Text style={styles.sub}>
              {trip.rate === null
                ? `No ${trip.currency} rate yet`
                : `1 SGD = ${rateAsText(trip.rate, 'perSgd')} ${trip.currency}`}
            </Text>
          )}

          <View style={styles.actions}>
            {trip.status === 'on' ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={() => { onSelect(trip.id); setTripStatus(trip.id, 'finished'); }} accessibilityRole="button">
                <Text style={styles.primaryText}>Finish</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.primaryBtn} onPress={turnOn} accessibilityRole="button">
                <Text style={styles.primaryText}>{trip.status === 'finished' ? 'Reopen' : 'Turn on'}</Text>
              </TouchableOpacity>
            )}
            {trip.status === 'planned' && trip.start_date <= today && (
              <TouchableOpacity style={styles.secondaryBtn} onPress={() => { onSelect(trip.id); setTripStatus(trip.id, 'finished'); }} accessibilityRole="button">
                <Text style={styles.primaryText}>Finish</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setRequest({ editing: trip })} accessibilityRole="button">
              <Text style={styles.primaryText}>Edit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {stats.breakdown.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Nothing logged to {trip.name} yet 🧈</Text>
          </View>
        ) : (
          <>
            <View style={[styles.card, styles.donut]}>
              <CategoryDonut
                segments={stats.breakdown.map((r, i) => ({ key: r.category_id, value: r.total, color: chartColors[i] }))}
                total={stats.total}
                size={210}
                strokeWidth={30}
                accessibilityLabel={`${trip.name}: SGD ${stats.total.toFixed(2)}; most spent on ${catInfo(stats.breakdown[0].category_id).name}`}
              />
            </View>
            <View style={styles.legend}>
              {stats.breakdown.map((row, i) => {
                const cat = catInfo(row.category_id);
                return (
                  <TouchableOpacity
                    key={row.category_id}
                    activeOpacity={0.7}
                    style={styles.row}
                    onPress={() => router.push({
                      pathname: '/category/[categoryId]',
                      params: { categoryId: row.category_id, trip: trip.id },
                    })}
                  >
                    <View style={[styles.dot, { backgroundColor: chartColors[i] }]}>
                      <Text style={styles.icon}>{cat.icon}</Text>
                    </View>
                    <View style={styles.rowMid}>
                      <Text style={styles.rowName}>{cat.name}</Text>
                      <Text style={styles.rowSub}>{row.count} {row.count === 1 ? 'entry' : 'entries'}</Text>
                    </View>
                    <View style={styles.rowRight}>
                      <Text style={styles.rowName}>SGD {money(row.total)}</Text>
                      <Text style={styles.rowSub}>{((row.total / stats.total) * 100).toFixed(0)}%</Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
      {sheet}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  strip: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.lg,
    backgroundColor: colors.bgCard, borderWidth: 1.5, borderColor: colors.bearBody,
  },
  chipActive: { backgroundColor: colors.butter, borderColor: colors.butter },
  chipNew: { borderStyle: 'dashed', borderColor: colors.bearShadow },
  chipText: { fontSize: 14, color: colors.textBrown, fontWeight: '500' },
  chipTextActive: { fontWeight: '700' },

  body: { paddingTop: 4, paddingBottom: 32 },
  card: {
    marginHorizontal: 20, marginBottom: 12, padding: 18, borderRadius: radius.xl,
    backgroundColor: colors.bgCard, ...cardShadow,
  },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontFamily: fonts.display, fontSize: 20, color: colors.textBrown, flexShrink: 1 },
  state: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.hairline },
  stateOn: { backgroundColor: colors.mint },
  stateText: { fontSize: 12, fontWeight: '700', color: colors.textBrown },
  sub: { fontSize: 13, color: colors.textSoft, marginTop: 2 },
  total: { fontFamily: fonts.display, fontSize: 32, color: colors.textBrown, marginTop: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  primaryBtn: { backgroundColor: colors.butter, borderRadius: radius.lg, paddingHorizontal: 22, paddingVertical: 10 },
  secondaryBtn: {
    borderRadius: radius.lg, paddingHorizontal: 22, paddingVertical: 10,
    borderWidth: 1.5, borderColor: colors.bearBody,
  },
  primaryText: { fontSize: 15, fontWeight: '700', color: colors.textBrown },
  donut: { alignItems: 'center', paddingVertical: 24 },

  legend: { paddingHorizontal: 20 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 8,
    borderRadius: radius.md, backgroundColor: colors.bgCard, ...softShadow,
  },
  dot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 18 },
  rowMid: { flex: 1 },
  rowRight: { alignItems: 'flex-end' },
  rowName: { fontSize: 15, fontWeight: '600', color: colors.textBrown },
  rowSub: { fontSize: 12, color: colors.textSoft, marginTop: 2 },
  chevron: { fontSize: 22, color: colors.bearShadow, fontWeight: '300' },

  empty: { alignItems: 'center', padding: 32, gap: 12 },
  emptyTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.textBrown },
  emptyText: { fontSize: 15, color: colors.textSoft, textAlign: 'center', lineHeight: 21 },
});
