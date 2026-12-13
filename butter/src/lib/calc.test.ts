import { describe, it, expect } from 'vitest';
import { round2, applyOp, fmt } from './calc';

describe('calculator maths', () => {
  it('rounds float artefacts to cents', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
  });
  it('divides by zero to NaN', () => {
    expect(applyOp(6, '÷', 0)).toBeNaN();
  });
  it('subtracts with the U+2212 minus sign', () => {
    expect(applyOp(10, '−', 4)).toBe(6);
  });
  it('formats without trailing zeros', () => {
    expect(fmt(2.5)).toBe('2.5');
    expect(fmt(3)).toBe('3');
  });
  it('formats non-finite values as 0', () => {
    expect(fmt(Infinity)).toBe('0');
  });
});
