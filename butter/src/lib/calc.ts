// Calculator maths for the Add Expense keypad (moved out of AddExpenseSheet so it
// can be unit-tested). Operators are the display glyphs: − is U+2212, × U+00D7,
// ÷ U+00F7.

export type Op = '+' | '−' | '×' | '÷';

// Round to cents, dodging float artefacts (e.g. 0.1 + 0.2).
export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export function applyOp(a: number, op: Op, b: number): number {
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return b === 0 ? NaN : a / b;
  }
}

// Clean display string: drop trailing zeros, max 2 dp.
export function fmt(n: number): string {
  if (!isFinite(n)) return '0';
  return Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(2)));
}
