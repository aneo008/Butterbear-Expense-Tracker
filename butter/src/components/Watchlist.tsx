import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { PriceSnapshot } from '../lib/priceData';
import { pricesAsOf, formatChange } from '../lib/priceFormat';
import { LoadResult } from '../lib/priceLoader';
import { STOCK_GROUPS, WATCHLIST } from '../constants/stocks';
import { colors, radius, fonts, cardShadow } from '../constants/theme';

// v1.9.3: the default watchlist on the Invest screen. Up moves mint, down moves warm
// peach; no red.

type Props = {
  data: PriceSnapshot | null;
  loading: boolean;
  error: LoadResult['error'];
  fromCache: boolean;
  onRefresh: () => void;
};

export default function Watchlist({ data, loading, error, fromCache, onRefresh }: Props) {
  const router = useRouter();
  const asOf = pricesAsOf(data);
  const note = loading && fromCache
    ? 'Showing saved prices while refreshing…'
    : error
      ? data ? "Showing saved prices — couldn't refresh" : 'Prices unavailable right now'
      : loading && !data ? 'Loading prices…' : null;

  return (
    <View>
      <View style={styles.headRow}>
        <Text style={styles.asOf}>
          {asOf ? `${asOf} · latest quote, others may be older` : 'Prices may be delayed'}
        </Text>
        <Pressable onPress={onRefresh} hitSlop={8} accessibilityLabel="prices-refresh" style={styles.refresh}>
          <Text style={styles.refreshText}>{loading ? '…' : '↻'}</Text>
        </Pressable>
      </View>
      {note && <Text style={styles.note} accessibilityLabel="prices-note">{note}</Text>}

      {STOCK_GROUPS.map(group => (
        <View key={group} style={styles.group}>
          <Text style={styles.groupLabel}>{group}</Text>
          <View style={styles.card}>
            {WATCHLIST.filter(s => s.group === group).map((s, i) => {
              const q = data?.quotes[s.ticker];
              const ch = formatChange(q);
              return (
                <Pressable
                  key={s.ticker}
                  style={[styles.row, i > 0 && styles.rowDivider]}
                  onPress={() => router.push(`/stock/${s.ticker}` as any)}
                  accessibilityLabel={`watch-${s.ticker}`}
                >
                  <View style={styles.rowMid}>
                    <Text style={styles.ticker}>{s.ticker}</Text>
                    <Text style={styles.name} numberOfLines={1}>{s.displayName}</Text>
                  </View>
                  <View style={styles.rowRight}>
                    <Text style={styles.price}>{q?.price != null ? `${q.price.toFixed(2)} USD` : '—'}</Text>
                    {ch && <Text style={[styles.change, { color: ch.up ? colors.upText : colors.downText }]}>{ch.text}</Text>}
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  asOf: { flex: 1, fontFamily: fonts.body, fontSize: 12, color: colors.textSoft },
  refresh: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.bgCard, alignItems: 'center', justifyContent: 'center' },
  refreshText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.textBrown },
  note: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.textSoft, marginTop: 6 },
  group: { marginTop: 12 },
  groupLabel: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textSoft, marginBottom: 6 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, paddingHorizontal: 14, ...cardShadow },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 8 },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.hairline },
  rowMid: { flex: 1 },
  ticker: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textBrown },
  name: { fontFamily: fonts.body, fontSize: 12, color: colors.textSoft },
  rowRight: { alignItems: 'flex-end' },
  price: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.textBrown },
  change: { fontFamily: fonts.bodyMedium, fontSize: 12 },
  chevron: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.textSoft },
});
