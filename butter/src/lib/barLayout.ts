// v1.9.2 Invest prices — geometry for the open-to-close bar chart (pure).
import { DayBar } from './priceData';

export type ChartRange = '1M' | '6M' | '1Y';
// Trading days per range; 1Y shows everything the sheet holds (about a year).
export const RANGE_DAYS: Record<ChartRange, number> = { '1M': 21, '6M': 126, '1Y': Infinity };
export type BarBox = { x: number; y: number; w: number; h: number; up: boolean; date: string };

/** Each bar spans open → close, scaled between the shown bars' min and max with 4% padding. */
export function layoutBars(bars: DayBar[], range: ChartRange, width: number, height: number): { boxes: BarBox[]; min: number; max: number } {
  const shown = bars.slice(-Math.min(bars.length, RANGE_DAYS[range]));
  if (!shown.length || width <= 0 || height <= 0) return { boxes: [], min: 0, max: 0 };
  let lo = Infinity, hi = -Infinity;
  for (const b of shown) { lo = Math.min(lo, b.open, b.close); hi = Math.max(hi, b.open, b.close); }
  const pad = (hi - lo) * 0.04 || Math.max(Math.abs(hi) * 0.01, 1);
  const min = lo - pad, max = hi + pad;
  const y = (v: number) => height - ((v - min) / (max - min)) * height;
  const slot = width / shown.length;
  const w = Math.max(1, slot * 0.7);
  const boxes = shown.map((b, i) => {
    const top = y(Math.max(b.open, b.close));
    const bottom = y(Math.min(b.open, b.close));
    let h = Math.max(1, bottom - top);
    const yy = Math.min(Math.max(0, top), height - h);
    h = Math.min(h, height - yy);
    return { x: i * slot + (slot - w) / 2, y: yy, w, h, up: b.close >= b.open, date: b.date };
  });
  return { boxes, min, max };
}
