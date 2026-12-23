import React from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import { StoreItem } from '../constants/storeItems';
import { colors, radius, fonts, cardShadow } from '../constants/theme';

// Asked before a swap that takes off something in another slot: a dress or overalls
// covers the legs, so it can't be worn with a skirt (see applyEquip in lib/equip).

type Props = {
  swap: { item: StoreItem; takesOff: StoreItem } | null; // null = hidden
  onConfirm: () => void;
  onCancel: () => void;
};

export default function SwapConfirmSheet({ swap, onConfirm, onCancel }: Props) {
  if (!swap) return null;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onCancel}>
      <Pressable style={styles.overlay} onPress={onCancel}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>Swap outfits?</Text>
          <Text style={styles.body}>
            {swap.item.name}: this will take off your {swap.takesOff.name}. Continue?
          </Text>
          <View style={styles.actions}>
            <Pressable style={[styles.btn, styles.btnCancel]} onPress={onCancel} accessibilityLabel="swap-cancel">
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnGo]} onPress={onConfirm} accessibilityLabel="swap-confirm">
              <Text style={styles.goText}>Continue</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#00000055', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: 24, alignItems: 'center', width: '100%', maxWidth: 320, ...cardShadow },
  title: { fontFamily: fonts.display, fontSize: 20, color: colors.textBrown, marginBottom: 8 },
  body: { fontFamily: fonts.body, fontSize: 15, color: colors.textBrown, textAlign: 'center', lineHeight: 21 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 20, alignSelf: 'stretch' },
  btn: { flex: 1, paddingVertical: 11, borderRadius: radius.pill, alignItems: 'center' },
  btnCancel: { backgroundColor: colors.bgCream },
  btnGo: { backgroundColor: colors.butter },
  cancelText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textBrown },
  goText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.textBrown },
});
