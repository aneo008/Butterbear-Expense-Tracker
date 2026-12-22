import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Pressable, ScrollView, Modal, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { backOrHome } from '../../src/lib/nav';
import { usePrices } from '../../src/lib/usePrices';
import { seriesFor } from '../../src/lib/priceData';
import { pricesAsOf, formatChange } from '../../src/lib/priceFormat';
import { ChartRange } from '../../src/lib/barLayout';
import { stockInfo } from '../../src/constants/stocks';
import { STOCK_TIPS, TipKey } from '../../src/constants/stockTips';
import PriceBars from '../../src/components/PriceBars';
import { colors, radius, fonts, cardShadow } from '../../src/constants/theme';

// v1.9.3: a beginner's stock page. Numbers first a beginner should learn to read,
// each with a tap-for-tip ⓘ. Prices from the owner's published sheet (usePrices).

const RANGES: ChartRange[] = ['1M', '6M', '1Y'];
const fmt = (n: number | null | undefined) => (n == null ? '—' : n.toFixed(2));

export default function StockScreen() {
  const router = useRouter();
  const { ticker = '' } = useLocalSearchParams<{ ticker: string }>();
  const info = stockInfo(String(ticker));
  const { data, error, loading, fromCache } = usePrices();
  const [range, setRange] = useState<ChartRange>('6M');
  const [tip, setTip] = useState<TipKey | null>(null);

  const back = (
    <Pressable onPress={() => backOrHome(router)} hitSlop={8} accessibilityLabel="back">
      <Text style={styles.back}>‹ Invest</Text>
    </Pressable>
  );

  if (!info) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.scroll}>
          {back}
          <Text style={styles.heading}>We don't follow that one yet</Text>
          <Text style={styles.about}>Pick a company from the watchlist on the Invest screen.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const q = data?.quotes[info.ticker];
  const ch = formatChange(q);
  const bars = data ? seriesFor(info.ticker, data) : [];
  const asOf = pricesAsOf(data, info.ticker);

  const Label = ({ k, text }: { k: TipKey; text: string }) => (
    <Pressable onPress={() => setTip(k)} hitSlop={6} accessibilityLabel={`tip-${k}`} style={styles.labelRow}>
      <Text style={styles.label}>{text}</Text>
      <Text style={styles.info}>ⓘ</Text>
    </Pressable>
  );
  const Stat = ({ k, label, value }: { k: TipKey; label: string; value: string }) => (
    <View style={styles.stat}>
      <Label k={k} text={label} />
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {back}
        <Text style={styles.heading}>{info.displayName}</Text>
        <Text style={styles.sub}>{info.ticker} · {info.group}</Text>
        <Text style={styles.about}>{info.about}</Text>

        <View style={styles.card}>
          <Label k="price" text="Price" />
          <Text style={styles.price}>{q?.price != null ? `${q.price.toFixed(2)} USD` : '—'}</Text>
          {ch && (
            <Pressable onPress={() => setTip('change')} accessibilityLabel="tip-change">
              <Text style={[styles.change, { color: ch.up ? colors.upText : colors.downText }]}>{ch.text} ⓘ</Text>
            </Pressable>
          )}
          {(!data || fromCache) && (
            <Text style={styles.note} accessibilityLabel="stock-prices-note">
              {data
                ? loading ? 'Showing saved prices while refreshing…' : 'Showing saved prices — couldn’t refresh'
                : loading ? 'Loading prices…' : 'Prices unavailable right now'}
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.chartHead}>
            <Label k="chart" text="Daily bars" />
            <View style={styles.chips}>
              {RANGES.map(r => (
                <Pressable key={r} onPress={() => setRange(r)} accessibilityLabel={`range-${r}`}
                  style={[styles.chip, range === r && styles.chipOn]}>
                  <Text style={[styles.chipText, range === r && styles.chipTextOn]}>{r}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <PriceBars bars={bars} range={range} />
          {info.regularPayout && (
            <Text style={styles.small}>
              {info.etf ? 'This fund has made regular distributions.' : 'This company has paid regular dividends.'}
              {' '}Payments can change or stop. Butter shows price changes only.
            </Text>
          )}
        </View>

        <View style={[styles.card, styles.grid]}>
          <Stat k="open" label="Open" value={fmt(q?.open)} />
          <Stat k="prevClose" label="Previous close" value={fmt(q?.prevClose)} />
          <Stat k="dayRange" label="Day range" value={q ? `${fmt(q.dayLow)} – ${fmt(q.dayHigh)}` : '—'} />
          <Stat k="range52" label="52-week range" value={q ? `${fmt(q.low52)} – ${fmt(q.high52)}` : '—'} />
          {info.etf && <Stat k="tracks" label="Tracks" value={info.etf.tracks} />}
          {info.etf && <Stat k="expenseRatio" label="Yearly fee" value={info.etf.expenseRatio ?? 'Not available'} />}
        </View>

        <Text style={styles.small}>
          {asOf ? `${asOf} · may be delayed` : 'Prices may be delayed'}
        </Text>
        <Text style={styles.small}>{info.etf?.expenseRatio ? 'Fund facts from:' : 'Read more:'}</Text>
        {info.sources.map(u => (
          <Text key={u} style={styles.link} onPress={() => Linking.openURL(u)}>{u.replace(/^https:\/\//, '')}</Text>
        ))}
        <Text style={styles.footer}>Practice with pretend money. Nothing here is financial advice.</Text>
      </ScrollView>

      <Modal transparent animationType="fade" visible={tip !== null} onRequestClose={() => setTip(null)}>
        <Pressable style={styles.overlay} onPress={() => setTip(null)}>
          <Pressable style={styles.tipCard} onPress={() => {}}>
            <Text style={styles.tipTitle}>{tip ? STOCK_TIPS[tip].title : ''}</Text>
            <Text style={styles.tipBody}>{tip ? STOCK_TIPS[tip].body : ''}</Text>
            <Pressable style={styles.button} onPress={() => setTip(null)} accessibilityLabel="tip-close">
              <Text style={styles.buttonText}>Got it!</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgCream },
  scroll: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 12 },
  back: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.textSoft, marginBottom: 12 },
  heading: { fontFamily: fonts.display, fontSize: 26, color: colors.textBrown },
  sub: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSoft, marginBottom: 8 },
  about: { fontFamily: fonts.body, fontSize: 14, color: colors.textBrown, lineHeight: 20, marginBottom: 12 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: 16, marginBottom: 12, ...cardShadow },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  label: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textSoft, textTransform: 'uppercase', letterSpacing: 0.3 },
  info: { fontSize: 12, color: colors.textSoft },
  price: { fontFamily: fonts.display, fontSize: 30, color: colors.textBrown, marginTop: 2 },
  change: { fontFamily: fonts.bodyBold, fontSize: 14 },
  note: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.textSoft, marginTop: 4 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.bgCream },
  chipOn: { backgroundColor: colors.butter },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textSoft },
  chipTextOn: { color: colors.textBrown },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  stat: { width: '50%', paddingRight: 8 },
  statValue: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textBrown, marginTop: 2 },
  small: { fontFamily: fonts.body, fontSize: 12, color: colors.textSoft, marginTop: 4 },
  link: { fontFamily: fonts.body, fontSize: 12, color: colors.textBrown, textDecorationLine: 'underline' },
  footer: { fontFamily: fonts.body, fontSize: 12, color: colors.textSoft, textAlign: 'center', marginTop: 24 },
  overlay: { flex: 1, backgroundColor: '#00000055', alignItems: 'center', justifyContent: 'center', padding: 28 },
  tipCard: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: 24, width: '100%', maxWidth: 340, ...cardShadow },
  tipTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.textBrown, marginBottom: 6 },
  tipBody: { fontFamily: fonts.body, fontSize: 14, color: colors.textBrown, lineHeight: 20 },
  button: { alignSelf: 'center', backgroundColor: colors.butter, borderRadius: radius.pill, paddingHorizontal: 28, paddingVertical: 10, marginTop: 16 },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textBrown },
});
