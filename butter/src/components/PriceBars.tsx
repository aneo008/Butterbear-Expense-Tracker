import React, { useState } from 'react';
import { View, Text, StyleSheet, LayoutChangeEvent } from 'react-native';
import Svg, { Rect, Line } from 'react-native-svg';
import { DayBar } from '../lib/priceData';
import { ChartRange, layoutBars } from '../lib/barLayout';
import { colors, fonts } from '../constants/theme';

// v1.9.3: one bar per trading day from open to close. Mint when the day closed at or
// above its open, warm peach when below. Butter never uses red.

type Props = { bars: DayBar[]; range: ChartRange; height?: number };

export default function PriceBars({ bars, range, height = 160 }: Props) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  const { boxes, min, max } = layoutBars(bars, range, width, height);

  return (
    <View onLayout={onLayout} style={{ height: height + 22 }} accessibilityLabel={`price-chart-${range}`}>
      {width > 0 && boxes.length === 0 && (
        <View style={[styles.empty, { height }]}>
          <Text style={styles.emptyText}>No price history yet</Text>
        </View>
      )}
      {width > 0 && boxes.length > 0 && (
        <>
          <Svg width={width} height={height}>
            <Line x1={0} y1={height - 0.5} x2={width} y2={height - 0.5} stroke={colors.hairline} strokeWidth={1} />
            {boxes.map(b => (
              <Rect key={b.date} x={b.x} y={b.y} width={b.w} height={b.h} rx={Math.min(2, b.w / 2)}
                fill={b.up ? colors.mint : colors.warnSoft} />
            ))}
          </Svg>
          <View style={styles.axis}>
            <Text style={styles.axisText}>{boxes[0].date}</Text>
            <Text style={styles.axisText}>{min.toFixed(2)} – {max.toFixed(2)}</Text>
            <Text style={styles.axisText}>{boxes[boxes.length - 1].date}</Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: fonts.body, fontSize: 13, color: colors.textSoft },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  axisText: { fontFamily: fonts.body, fontSize: 11, color: colors.textSoft },
});
