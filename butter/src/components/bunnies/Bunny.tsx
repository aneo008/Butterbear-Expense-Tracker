import React from 'react';
import Svg, { Circle, Ellipse, Path, G } from 'react-native-svg';
import { CurrencyCode, CURRENCIES } from '../../constants/currencies';

// v1.9.0 Invest bunnies, redrawn from the user's reference art (2026-12-20):
// flat round shapes, no outlines, dot eyes with a highlight, blush cheeks — the
// same family as Butter (design/butter-happy.svg).
// - SBD, the Strawberry bunny: pink, two upright ears, a five-leaf strawberry cap,
//   a soft smile, hugging a strawberry.
// - OSD, the Osaka bunny: yellow, one upright and one floppy ear, an open "w"
//   smile, hugging a golden star coin.
// `headOnly` is the small badge icon (readable at ~20px).

type Props = { currency: CurrencyCode; size?: number; headOnly?: boolean };

const EYE = '#3E2A1E';
const NOSE = '#5A3A28';
const BLUSH = '#F4A6A0';

// Five rounded leaves around (cx, cy), like the reference's strawberry cap.
function LeafCap({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const leaves = [-90, -18, 54, 126, 198].map(deg => {
    const a = (deg * Math.PI) / 180;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    return <Ellipse key={deg} cx={x} cy={y} rx={r * 0.95} ry={r * 0.62} fill="#6FA845" transform={`rotate(${deg} ${x} ${y})`} />;
  });
  return <G>{leaves}<Circle cx={cx} cy={cy} r={r * 0.8} fill="#6FA845" /></G>;
}

export default function Bunny({ currency, size = 64, headOnly = false }: Props) {
  const { color, lightColor } = CURRENCIES[currency];
  const strawberry = currency === 'SBD';
  const viewBox = headOnly ? '26 0 190 192' : '0 0 240 300';
  const height = headOnly ? size * (192 / 190) : size * 1.25;

  return (
    <Svg width={size} height={height} viewBox={viewBox}>
      {/* ears */}
      <Ellipse cx={92} cy={64} rx={22} ry={52} fill={color} transform="rotate(-8 92 64)" />
      <Ellipse cx={92} cy={68} rx={12} ry={36} fill={lightColor} transform="rotate(-8 92 68)" />
      {strawberry ? (
        <G>
          <Ellipse cx={148} cy={64} rx={22} ry={52} fill={color} transform="rotate(8 148 64)" />
          <Ellipse cx={148} cy={68} rx={12} ry={36} fill={lightColor} transform="rotate(8 148 68)" />
        </G>
      ) : (
        <G>
          {/* floppy ear: a short upright base that folds over to the right */}
          <Ellipse cx={150} cy={74} rx={21} ry={34} fill={color} transform="rotate(12 150 74)" />
          <Ellipse cx={182} cy={62} rx={30} ry={16} fill={color} transform="rotate(28 182 62)" />
          <Path d="M144,62 L160,48 L158,82 Z" fill={lightColor} />
        </G>
      )}

      {!headOnly && (
        <G>
          {/* body, belly, feet */}
          <Ellipse cx={88} cy={284} rx={22} ry={12} fill={color} />
          <Ellipse cx={152} cy={284} rx={22} ry={12} fill={color} />
          <Ellipse cx={120} cy={230} rx={58} ry={56} fill={color} />
          <Ellipse cx={120} cy={250} rx={34} ry={28} fill={lightColor} />
          {/* held item */}
          {strawberry ? (
            <G>
              <Path d="M98,206 Q120,194 142,206 Q144,234 120,250 Q96,234 98,206 Z" fill="#E0413F" />
              {[[110, 214], [130, 214], [120, 224], [108, 230], [132, 230], [120, 240]].map(([x, y]) => (
                <Ellipse key={`${x}-${y}`} cx={x} cy={y} rx={2.2} ry={3} fill="#FCEBC8" />
              ))}
              <LeafCap cx={120} cy={203} r={7} />
            </G>
          ) : (
            <G>
              <Circle cx={120} cy={220} r={24} fill="#F29A1F" />
              <Path
                d="M120,205 L124.4,214.5 L134.8,215.6 L127,222.6 L129.2,232.8 L120,227.6 L110.8,232.8 L113,222.6 L105.2,215.6 L115.6,214.5 Z"
                fill="#FFE680"
              />
            </G>
          )}
          {/* paws hugging the item */}
          <Ellipse cx={92} cy={224} rx={15} ry={18} fill={color} />
          <Ellipse cx={148} cy={224} rx={15} ry={18} fill={color} />
        </G>
      )}

      {/* head */}
      <Ellipse cx={120} cy={130} rx={72} ry={60} fill={color} />
      {strawberry && <LeafCap cx={120} cy={82} r={10} />}
      <Ellipse cx={76} cy={150} rx={14} ry={8.5} fill={BLUSH} opacity={0.85} />
      <Ellipse cx={164} cy={150} rx={14} ry={8.5} fill={BLUSH} opacity={0.85} />
      <Circle cx={94} cy={130} r={10} fill={EYE} />
      <Circle cx={146} cy={130} r={10} fill={EYE} />
      <Circle cx={97} cy={126} r={3} fill="#FFFFFF" />
      <Circle cx={149} cy={126} r={3} fill="#FFFFFF" />
      <Ellipse cx={120} cy={143} rx={6} ry={4} fill={NOSE} />
      {strawberry ? (
        <Path d="M108,152 Q120,163 132,152" stroke={NOSE} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      ) : (
        <G>
          <Path d="M109,153 Q120,172 131,153 Z" fill="#EC7A80" />
          <Path d="M104,150 Q112,158 120,150 Q128,158 136,150" stroke={NOSE} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      )}
    </Svg>
  );
}
