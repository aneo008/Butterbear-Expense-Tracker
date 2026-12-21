import { describe, it, expect } from 'vitest';
import { layoutBars, RANGE_DAYS } from './barLayout';
import { DayBar } from './priceData';

const bars = (n: number): DayBar[] =>
  Array.from({ length: n }, (_, i) => ({ date: `2026-01-${String(i + 1).padStart(2, '0')}`, open: 100 + i, close: 100 + i + (i % 2 ? -0.5 : 0.5) }));

describe('layoutBars', () => {
  it('takes the last N days for the range', () => {
    const many = Array.from({ length: 300 }, (_, i) => ({ date: `d${String(i).padStart(3, '0')}`, open: 1, close: 2 }));
    expect(layoutBars(many, '1M', 300, 100).boxes).toHaveLength(RANGE_DAYS['1M']);
    expect(layoutBars(many, '6M', 300, 100).boxes).toHaveLength(126);
    expect(layoutBars(many, '1Y', 300, 100).boxes).toHaveLength(300);
    expect(layoutBars(many, '1M', 300, 100).boxes.at(-1)!.date).toBe('d299');
  });

  it('up and down', () => {
    const { boxes } = layoutBars([
      { date: 'a', open: 1, close: 2 },
      { date: 'b', open: 2, close: 1 },
      { date: 'c', open: 1.5, close: 1.5 },
    ], '1Y', 300, 100);
    expect(boxes.map(b => b.up)).toEqual([true, false, true]);
    expect(boxes[2].h).toBeGreaterThanOrEqual(1);
  });

  it('fewer bars than the range', () => {
    const { boxes } = layoutBars(bars(3), '1Y', 300, 100);
    expect(boxes).toHaveLength(3);
    const right = boxes.at(-1)!.x + boxes.at(-1)!.w;
    expect(right).toBeGreaterThan(250);
    expect(right).toBeLessThanOrEqual(300);
  });

  it('empty input gives no boxes', () => {
    expect(layoutBars([], '6M', 300, 100).boxes).toEqual([]);
  });

  it('boxes stay inside the canvas', () => {
    for (const b of layoutBars(bars(30), '1M', 300, 100).boxes) {
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y + b.h).toBeLessThanOrEqual(100);
      expect(b.x).toBeGreaterThanOrEqual(0);
    }
  });

  it('a single flat price still draws inside the canvas', () => {
    const { boxes } = layoutBars([{ date: 'a', open: 5, close: 5 }], '1M', 300, 100);
    expect(boxes[0].y).toBeGreaterThanOrEqual(0);
    expect(boxes[0].y + boxes[0].h).toBeLessThanOrEqual(100);
  });
});
