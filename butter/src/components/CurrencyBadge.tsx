import React, { useState } from 'react';
import { Text, StyleSheet, Pressable, TextStyle, StyleProp } from 'react-native';
import Bunny from './bunnies/Bunny';
import CurrencySheet from './CurrencySheet';
import { CurrencyCode, CURRENCIES, formatSbd } from '../constants/currencies';
import { radius, fonts, colors } from '../constants/theme';

// v1.9.0 Invest: an amount with its bunny. Tapping it opens that bunny's card,
// so a user who forgets what SBD / OSD stands for can always check.
// `cents` omitted → just the bunny + code (e.g. "OSD · arrives with brokers").

type Props = {
  currency: CurrencyCode;
  cents?: number;
  label?: string;
  textStyle?: StyleProp<TextStyle>;
  iconSize?: number;
};

export default function CurrencyBadge({ currency, cents, label, textStyle, iconSize = 22 }: Props) {
  const [open, setOpen] = useState(false);
  const text = label ?? (cents !== undefined && currency === 'SBD' ? formatSbd(cents) : currency);
  return (
    <>
      <Pressable
        style={[styles.badge, { backgroundColor: CURRENCIES[currency].lightColor }]}
        onPress={() => setOpen(true)}
        accessibilityLabel={`currency-${currency}`}
      >
        <Bunny currency={currency} size={iconSize} headOnly />
        <Text style={[styles.text, textStyle]}>{text}</Text>
      </Pressable>
      <CurrencySheet currency={currency} visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: radius.pill, paddingLeft: 6, paddingRight: 12, paddingVertical: 4 },
  text: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textBrown },
});
