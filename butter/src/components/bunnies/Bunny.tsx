import React from 'react';
import Svg, { Circle, Ellipse, Path, G } from 'react-native-svg';
import { CurrencyCode, CURRENCIES } from '../../constants/currencies';

// v1.9.0 PLACEHOLDER art for the two Invest bunnies, built from the same simple
// round shapes as Butter (design/butter-happy.svg): no outlines, dot eyes with a
// highlight, blush cheeks. To be redrawn from the user's reference art.
// `headOnly` is the small badge icon (readable at ~20px).

type Props = { currency: CurrencyCode; size?: number; headOnly?: boolean };

const EYE = '#43321F';
const BLUSH = '#F4A6A0';

export default function Bunny({ currency, size = 64, headOnly = false }: Props) {
  const { color, lightColor } = CURRENCIES[currency];
  const strawberry = currency === 'SBD';
  // Head-only crops the viewBox to the ears + head.
  const viewBox = headOnly ? '20 0 200 190' : '0 0 240 300';
  return (
    <Svg width={size} height={headOnly ? size * 0.95 : size * 1.25} viewBox={viewBox}>
      {/* ears */}
      <Ellipse cx={88} cy={52} rx={20} ry={48} fill={color} />
      <Ellipse cx={88} cy={56} rx={10} ry={34} fill={lightColor} />
      <G transform={strawberry ? undefined : 'rotate(18 152 92)'}>
        <Ellipse cx={152} cy={52} rx={20} ry={48} fill={color} />
        <Ellipse cx={152} cy={56} rx={10} ry={34} fill={lightColor} />
      </G>
      {strawberry && (
        // leaf cap between the ears
        <G>
          <Ellipse cx={108} cy={84} rx={14} ry={7} fill="#7CB66B" transform="rotate(-25 108 84)" />
          <Ellipse cx={132} cy={84} rx={14} ry={7} fill="#7CB66B" transform="rotate(25 132 84)" />
          <Circle cx={120} cy={82} r={6} fill="#6AA45A" />
        </G>
      )}
      {!headOnly && (
        <G>
          {/* body, feet, arms */}
          <Ellipse cx={120} cy={222} rx={62} ry={56} fill={color} />
          <Ellipse cx={120} cy={230} rx={38} ry={38} fill={lightColor} />
          <Ellipse cx={88} cy={276} rx={24} ry={14} fill={color} />
          <Ellipse cx={152} cy={276} rx={24} ry={14} fill={color} />
          <Ellipse cx={72} cy={230} rx={15} ry={21} fill={color} transform="rotate(22 72 230)" />
          <Ellipse cx={168} cy={230} rx={15} ry={21} fill={color} transform="rotate(-22 168 230)" />
          {strawberry ? (
            <G>
              <Path d="M104,222 Q120,206 136,222 Q132,252 120,258 Q108,252 104,222 Z" fill="#E8505B" />
              <Ellipse cx={120} cy={216} rx={12} ry={5} fill="#7CB66B" />
              <Circle cx={114} cy={232} r={1.8} fill="#FCE3E8" />
              <Circle cx={126} cy={232} r={1.8} fill="#FCE3E8" />
              <Circle cx={120} cy={243} r={1.8} fill="#FCE3E8" />
            </G>
          ) : (
            <G>
              <Circle cx={120} cy={234} r={20} fill="#E9B23A" />
              <Circle cx={120} cy={234} r={15} fill="#F5C45E" />
              <Path d="M120,224 L123,231 L130,231 L124.5,235.5 L126.5,242.5 L120,238 L113.5,242.5 L115.5,235.5 L110,231 L117,231 Z" fill="#FFF3C9" />
            </G>
          )}
        </G>
      )}
      {/* head */}
      <Circle cx={120} cy={130} r={62} fill={color} />
      <Ellipse cx={120} cy={152} rx={28} ry={20} fill={lightColor} />
      <Ellipse cx={82} cy={152} rx={12} ry={7} fill={BLUSH} opacity={0.7} />
      <Ellipse cx={158} cy={152} rx={12} ry={7} fill={BLUSH} opacity={0.7} />
      <Circle cx={98} cy={128} r={8} fill={EYE} />
      <Circle cx={142} cy={128} r={8} fill={EYE} />
      <Circle cx={95} cy={122} r={2.6} fill="#FFFFFF" />
      <Circle cx={139} cy={122} r={2.6} fill="#FFFFFF" />
      <Ellipse cx={120} cy={143} rx={6} ry={4.5} fill="#C77B86" />
      <Path d="M110,152 Q120,162 130,152" stroke="#7A4F37" strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}
