import React from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import Bunny from './bunnies/Bunny';
import { CurrencyCode, CURRENCIES } from '../constants/currencies';
import { colors, radius, fonts, cardShadow } from '../constants/theme';

// v1.9.0 Invest: tap any SBD / OSD badge to open this — what the currency is,
// what it stands for, its rate and how you get it. Same layout as CoinSheet.

type Props = { currency: CurrencyCode; visible: boolean; onClose: () => void };

export default function CurrencySheet({ currency, visible, onClose }: Props) {
  const c = CURRENCIES[currency];
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={[styles.halo, { backgroundColor: c.lightColor }]}>
            <Bunny currency={currency} size={84} />
          </View>
          <Text style={styles.title}>{c.name} · {currency}</Text>
          <Text style={styles.sub}>Meet {c.bunny}</Text>
          <Text style={styles.body}>{c.standsFor}</Text>
          <View style={[styles.rate, { backgroundColor: c.lightColor }]}>
            <Text style={styles.rateText}>{c.rateLine}</Text>
          </View>
          <Text style={styles.sectionTitle}>{c.available ? 'How you get it' : 'Coming soon'}</Text>
          <Text style={styles.body}>{c.howToGet}</Text>
          <Pressable style={styles.button} onPress={onClose} accessibilityLabel="currency-close">
            <Text style={styles.buttonText}>Got it!</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#00000055', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: 24, alignItems: 'center', width: '100%', maxWidth: 340, ...cardShadow },
  halo: { borderRadius: radius.pill, padding: 10, marginBottom: 8 },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.textBrown },
  sub: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSoft, marginBottom: 10 },
  body: { fontFamily: fonts.body, fontSize: 14, color: colors.textBrown, textAlign: 'center', lineHeight: 20 },
  rate: { borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 6, marginTop: 12 },
  rateText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.textBrown },
  sectionTitle: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textSoft, textTransform: 'uppercase', letterSpacing: 0.3, marginTop: 16, marginBottom: 4 },
  button: { backgroundColor: colors.butter, borderRadius: radius.pill, paddingHorizontal: 32, paddingVertical: 11, marginTop: 18 },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textBrown },
});
