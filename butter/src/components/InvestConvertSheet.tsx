import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, TextInput } from 'react-native';
import { useExpenseStore } from '../store/useExpenseStore';
import { returnAllowance, SBD_CENTS_PER_COIN } from '../lib/investMath';
import { formatSbd } from '../constants/currencies';
import { todayISO } from '../lib/date';
import { colors, radius, fonts, cardShadow } from '../constants/theme';

// v1.9.0 Invest: convert whole coins → SBD ('in') or SBD → coins ('out').
// The limit shown is the coin balance (in) or this week's return allowance (out).
// A rejected conversion shows a gentle warnSoft line and never throws.

type Props = {
  direction: 'in' | 'out';
  visible: boolean;
  onClose: () => void;
  onConverted?: (direction: 'in' | 'out', coins: number) => void;
};

export default function InvestConvertSheet({ direction, visible, onClose, onConverted }: Props) {
  const { gameState, investState, investCoinsIn, investCoinsOut } = useExpenseStore();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  // One conversion per opening: a second tap can land before the sheet has gone.
  const submitted = useRef(false);

  useEffect(() => { if (visible) { setText(''); setError(null); submitted.current = false; } }, [visible]);

  const max = direction === 'in' ? gameState.coins : returnAllowance(investState, todayISO()).maxCoins;
  const coins = /^\d+$/.test(text) ? parseInt(text, 10) : 0;
  const valid = coins > 0 && coins <= max;

  const confirm = () => {
    if (submitted.current) return;
    const r = direction === 'in' ? investCoinsIn(coins) : investCoinsOut(coins);
    if (r.ok) {
      submitted.current = true;
      onClose();
      onConverted?.(direction, coins);
      return;
    }
    setError(
      r.reason === 'not_enough_coins' ? "That's more coins than you have."
        : r.reason === 'over_allowance' ? "That's more than you can return this week."
          : 'Please enter a whole number of coins.'
    );
  };

  const over = coins > max;
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>{direction === 'in' ? 'Coins → SBD' : 'SBD → coins'}</Text>
          <Text style={styles.sub}>
            {direction === 'in' ? `You have 🪙 ${max}` : `You can return up to 🪙 ${max} right now`}
          </Text>

          <TextInput
            style={styles.input}
            value={text}
            onChangeText={t => { setText(t.replace(/[^\d]/g, '')); setError(null); }}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor={colors.textSoft}
            accessibilityLabel="convert-amount"
            autoFocus
          />
          <Text style={styles.preview}>
            {direction === 'in' ? '= ' : '← '}{formatSbd(coins * SBD_CENTS_PER_COIN)}
          </Text>

          <View style={styles.chips}>
            {[10, 50].filter(n => n <= max).map(n => (
              <Pressable key={n} style={styles.chip} onPress={() => { setText(String(n)); setError(null); }}>
                <Text style={styles.chipText}>{n}</Text>
              </Pressable>
            ))}
            {max > 0 && (
              <Pressable style={styles.chip} onPress={() => { setText(String(max)); setError(null); }}>
                <Text style={styles.chipText}>All ({max})</Text>
              </Pressable>
            )}
          </View>

          {(error || over) && (
            <Text style={styles.warn}>
              {error ?? (direction === 'in' ? "That's more coins than you have." : "That's more than you can return this week.")}
            </Text>
          )}

          <View style={styles.buttons}>
            <Pressable style={styles.ghostBtn} onPress={onClose}>
              <Text style={styles.ghostText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.button, !valid && styles.buttonDisabled]}
              onPress={valid ? confirm : undefined}
              accessibilityLabel="convert-confirm"
            >
              <Text style={styles.buttonText}>Convert</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#00000055', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: 24, alignItems: 'center', width: '100%', maxWidth: 340, ...cardShadow },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.textBrown },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft, marginTop: 2, marginBottom: 12 },
  input: {
    fontFamily: fonts.display, fontSize: 40, color: colors.textBrown, textAlign: 'center',
    width: 180, paddingVertical: 4, borderBottomWidth: 2, borderBottomColor: colors.butter,
    // web: drop the browser's focus ring (the butter underline already shows focus)
    ...({ outlineStyle: 'none' } as object),
  },
  preview: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSoft, marginTop: 8 },
  chips: { flexDirection: 'row', gap: 8, marginTop: 14 },
  chip: { backgroundColor: colors.bgCream, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 6 },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.textBrown },
  warn: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.warnSoft, marginTop: 12, textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 18 },
  ghostBtn: { paddingHorizontal: 20, paddingVertical: 12 },
  ghostText: { fontSize: 15, fontFamily: fonts.bodyMedium, color: colors.textSoft },
  button: { backgroundColor: colors.butter, borderRadius: radius.pill, paddingHorizontal: 32, paddingVertical: 12 },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { fontSize: 16, fontFamily: fonts.bodyBold, color: colors.textBrown },
});
