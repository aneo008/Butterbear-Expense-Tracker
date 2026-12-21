import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useExpenseStore } from '../src/store/useExpenseStore';
import { backOrHome } from '../src/lib/nav';
import { returnAllowance, sbdValueCoins } from '../src/lib/investMath';
import { todayISO } from '../src/lib/date';
import { unseenTourCards, unseenTourStages, allTourCards, JIT, LESSON_DECKS, Card } from '../src/constants/investContent';
import CurrencyBadge from '../src/components/CurrencyBadge';
import InvestConvertSheet from '../src/components/InvestConvertSheet';
import CardDeckSheet from '../src/components/CardDeckSheet';
import LearnShelf from '../src/components/LearnShelf';
import Watchlist from '../src/components/Watchlist';
import { usePrices } from '../src/lib/usePrices';
import { colors, radius, fonts, cardShadow } from '../src/constants/theme';

// v1.9.0 Invest — the wallet. Opened from the Shop's Invest card (a stack route,
// not a 5th tab). Design: docs/superpowers/specs/2026-12-20-v1.9-invest-design.md

// `stages`: tour stages this deck counts as showing (marked seen when it closes).
// `jit`: the just-in-time trigger it answers (marked seen when it closes).
type Deck = { cards: Card[]; kind: 'tour' | 'replay' | 'jit'; deckId?: string; stages?: number[]; jit?: string };

export default function InvestScreen() {
  const router = useRouter();
  const { gameState, investState, markInvestSeen, finishLessonDeck } = useExpenseStore();
  // Direction is kept apart from open/closed so a closing sheet keeps its own title.
  const [convertDir, setConvertDir] = useState<'in' | 'out'>('in');
  const [convertOpen, setConvertOpen] = useState(false);
  const openConvert = (dir: 'in' | 'out') => {
    // Converting first means no automatic tour on top of the sheet this visit
    // (it stays unseen, so it shows next time).
    if (tourTimer.current) { clearTimeout(tourTimer.current); tourTimer.current = null; }
    setConvertDir(dir);
    setConvertOpen(true);
  };
  // Pending delayed openings (auto-tour, just-in-time lesson); cleared on leave.
  const tourTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const prices = usePrices();

  // First open: the tour cards not yet seen, once.
  useEffect(() => {
    const cards = unseenTourCards(investState.tour_seen);
    if (cards.length) {
      const stages = unseenTourStages(investState.tour_seen);
      tourTimer.current = setTimeout(() => setDeck(d => d ?? { cards, kind: 'tour', stages }), 600);
    }
    return () => {
      if (tourTimer.current) clearTimeout(tourTimer.current);
      if (jitTimer.current) clearTimeout(jitTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openReplay = () => {
    // Opening the tour by hand replaces the automatic one, and counts as seeing it.
    if (tourTimer.current) { clearTimeout(tourTimer.current); tourTimer.current = null; }
    setDeck({ cards: allTourCards(), kind: 'replay', stages: unseenTourStages(investState.tour_seen) });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const closeDeck = (finished: boolean) => {
    // Mark every tour stage whose cards were shown, and the just-in-time trigger.
    deck?.stages?.forEach(stage => markInvestSeen('tour', stage));
    if (deck?.jit) markInvestSeen('jit', deck.jit);
    if (deck?.kind === 'jit' && finished && deck.deckId) {
      const paid = finishLessonDeck(deck.deckId);
      if (paid > 0) setToast(`+${paid} 🪙 for finishing a lesson`);
    }
    setDeck(null);
  };

  const onConverted = (direction: 'in' | 'out', coins: number) => {
    setToast(direction === 'in' ? `🪙 ${coins} → SBD` : `🪙 ${coins} back to your coins`);
    if (direction === 'in' && !investState.jit_seen.includes('first_coins_in')) {
      const d = LESSON_DECKS.find(x => x.id === JIT.first_coins_in);
      // Marked seen when it closes (closeDeck), so leaving first doesn't lose it.
      if (jitTimer.current) clearTimeout(jitTimer.current);
      // Never replaces a deck that's already open: it then stays unseen and
      // shows on a later coins-in.
      if (d) jitTimer.current = setTimeout(() => setDeck(cur => cur ?? { cards: d.cards, kind: 'jit', deckId: d.id, jit: 'first_coins_in' }), 400);
    }
  };

  const allowance = returnAllowance(investState, todayISO());
  const worth = sbdValueCoins(investState);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => backOrHome(router)} hitSlop={8} accessibilityLabel="back">
            <Text style={styles.back}>‹ Shop</Text>
          </Pressable>
          <Text style={styles.heading}>Invest</Text>
          <Pressable
            onPress={openReplay}
            hitSlop={8}
            style={styles.help}
            accessibilityLabel="invest-tour-replay"
          >
            <Text style={styles.helpText}>?</Text>
          </Pressable>
        </View>

        {/* SBD wallet */}
        <View style={styles.wallet}>
          <Text style={styles.label}>Your wallet</Text>
          <CurrencyBadge currency="SBD" cents={investState.sbd_cents} textStyle={styles.balance} iconSize={30} />
          <Text style={styles.worth}>= 🪙 {worth} · you have 🪙 {gameState.coins} to convert</Text>

          <View style={styles.actions}>
            <Pressable
              style={[styles.action, gameState.coins <= 0 && styles.actionOff]}
              onPress={gameState.coins > 0 ? () => openConvert('in') : undefined}
              accessibilityLabel="convert-in"
            >
              <Text style={styles.actionText}>Coins → SBD</Text>
            </Pressable>
            <Pressable
              style={[styles.action, styles.actionGhost, allowance.maxCoins <= 0 && styles.actionOff]}
              onPress={allowance.maxCoins > 0 ? () => openConvert('out') : undefined}
              accessibilityLabel="convert-out"
            >
              <Text style={styles.actionText}>SBD → coins</Text>
            </Pressable>
          </View>
          <Text style={styles.rule}>
            Free to return: 🪙 {allowance.freeCoins} · Profit allowance left this week: 🪙 {allowance.profitLeft}
          </Text>
        </View>

        {/* OSD — not yet */}
        <View style={styles.osd}>
          <CurrencyBadge currency="OSD" label="OSD · arrives with brokers" />
        </View>

        <Text style={styles.section}>Watchlist</Text>
        <Watchlist
          data={prices.data}
          loading={prices.loading}
          error={prices.error}
          fromCache={prices.fromCache}
          onRefresh={prices.refresh}
        />

        <Text style={styles.section}>Learn</Text>
        <LearnShelf onRewarded={coins => setToast(`+${coins} 🪙 for finishing a lesson`)} />

        <Text style={styles.footer}>Practice with pretend money. Nothing here is financial advice.</Text>
      </ScrollView>

      {toast && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      <InvestConvertSheet
        direction={convertDir}
        visible={convertOpen}
        onClose={() => setConvertOpen(false)}
        onConverted={onConverted}
      />
      <CardDeckSheet
        key={deck ? `${deck.kind}-${deck.deckId ?? ''}` : 'none'}
        cards={deck?.cards ?? []}
        visible={deck !== null}
        onFinish={() => closeDeck(true)}
        onClose={() => closeDeck(false)}
        finishLabel={deck?.kind === 'tour' ? "Let's go!" : 'Done'}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgCream },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 16 },
  back: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.textSoft, minWidth: 60 },
  heading: { fontFamily: fonts.display, fontSize: 28, color: colors.textBrown },
  help: { minWidth: 60, alignItems: 'flex-end' },
  helpText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.textBrown, width: 30, height: 30, lineHeight: 30, textAlign: 'center', borderRadius: 15, backgroundColor: colors.bgCard, overflow: 'hidden' },
  wallet: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: 20, gap: 8, ...cardShadow },
  label: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textSoft, textTransform: 'uppercase', letterSpacing: 0.3 },
  balance: { fontFamily: fonts.display, fontSize: 24 },
  worth: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  action: { flex: 1, backgroundColor: colors.butter, borderRadius: radius.pill, paddingVertical: 12, alignItems: 'center' },
  actionGhost: { backgroundColor: colors.bgCream },
  actionOff: { opacity: 0.4 },
  actionText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textBrown },
  rule: { fontFamily: fonts.body, fontSize: 12, color: colors.textSoft, marginTop: 2 },
  osd: { marginTop: 14, opacity: 0.8 },
  section: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.textSoft, textTransform: 'uppercase', letterSpacing: 0.3, marginTop: 24, marginBottom: 8 },
  footer: { fontFamily: fonts.body, fontSize: 12, color: colors.textSoft, textAlign: 'center', marginTop: 28 },
  toast: { position: 'absolute', bottom: 40, alignSelf: 'center', backgroundColor: colors.textBrown, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 10 },
  toastText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.bgCream },
});
