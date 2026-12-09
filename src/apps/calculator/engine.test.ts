import { describe, expect, it } from 'vitest';
import {
  EMPTY_CALC,
  backspace,
  convert,
  converterKey,
  evaluate,
  exprFontSize,
  formatNumber,
  livePreview,
  pressEquals,
  pressKey,
  recall,
  type Calc,
  type CalcKey,
} from './engine';

/** Presses keys in order; throws if one is rejected. */
function type(keys: string, from: Calc = EMPTY_CALC): Calc {
  let c = from;
  for (const k of keys.split(' ')) {
    const next = pressKey(c, k as CalcKey);
    if (!next) throw new Error(`rejected "${k}" after "${c.expr}"`);
    c = next;
  }
  return c;
}

describe('evaluate', () => {
  it.each([
    ['2+3×4', 14],
    ['(2+3)×4', 20],
    ['10÷4', 2.5],
    ['−5+2', -3],
    ['2^3^2', 512],
    ['−2^2', -4],
    ['2^−1', 0.5],
    ['50%', 0.5],
    ['200×10%', 20],
    ['3²', 9],
    ['5!', 120],
    ['√(9)!', 6],
    ['√(16)', 4],
    ['2×π', 2 * Math.PI],
    ['5.', 5],
    ['1.5e3+1', 1501],
    ['1e−3', 0.001],
  ])('%s = %d', (expr, want) => {
    expect(evaluate(expr)).toBeCloseTo(want, 10);
  });

  it('forgives an unfinished tail', () => {
    expect(evaluate('2×(3+')).toBe(6);
    expect(evaluate('7+')).toBe(7);
    expect(evaluate('√(4')).toBe(2);
    expect(evaluate('2×√(')).toBe(2);
  });

  it('returns null for nonsense and non-finite results', () => {
    expect(evaluate('')).toBeNull();
    expect(evaluate('−')).toBeNull();
    expect(evaluate('2)')).toBeNull();
    expect(evaluate('1÷0')).toBeNull();
    expect(evaluate('√(−4)')).toBeNull();
    expect(evaluate('2.5!')).toBeNull();
    expect(evaluate('abc')).toBeNull();
  });
});

describe('formatNumber', () => {
  it('formats like the prototype', () => {
    expect(formatNumber(1234567.5)).toBe('1,234,567.5');
    expect(formatNumber(0.1 + 0.2)).toBe('0.3');
    expect(formatNumber(1e16)).toBe('1.000000e16');
    expect(formatNumber(1.5e-12)).toBe('1.500000e-12');
    expect(formatNumber(-0)).toBe('0');
    expect(formatNumber(Infinity)).toBeNull();
  });
});

describe('pressKey', () => {
  it('builds an expression', () => {
    expect(type('1 2 + 3 . 5').expr).toBe('12+3.5');
  });

  it('inserts × before a number or bracket that follows a value', () => {
    expect(type('π 2').expr).toBe('π×2');
    expect(type('2 √').expr).toBe('2×√(');
    expect(type('2 π').expr).toBe('2×π');
    expect(type('3 ()').expr).toBe('3×(');
  });

  it('smart parentheses open and close', () => {
    expect(type('() 2 + 3 () × 4').expr).toBe('(2+3)×4');
  });

  it('replaces a trailing operator, but keeps a leading minus', () => {
    expect(type('5 + ×').expr).toBe('5×');
    expect(type('−').expr).toBe('−');
    expect(pressKey(type('−'), '+')).toBeNull();
    expect(pressKey(EMPTY_CALC, '×')).toBeNull();
  });

  it('allows minus after ( and ^ but not other operators', () => {
    expect(type('() −').expr).toBe('(−');
    expect(type('2 ^ −').expr).toBe('2^−');
    expect(pressKey(type('()'), '×')).toBeNull();
  });

  it('rejects a second decimal point and a postfix with nothing to apply to', () => {
    expect(pressKey(type('1 . 5'), '.')).toBeNull();
    expect(type('.').expr).toBe('0.');
    expect(type('2 + .').expr).toBe('2+0.');
    expect(pressKey(EMPTY_CALC, '%')).toBeNull();
    expect(pressKey(type('2 +'), '!')).toBeNull();
  });

  it('caps the expression length', () => {
    let c = EMPTY_CALC;
    for (let i = 0; i < 40; i++) c = pressKey(c, '9')!;
    expect(pressKey(c, '9')).toBeNull();
  });

  it('after =, a digit starts over and an operator continues', () => {
    const r = pressEquals(type('2 + 3'));
    if (r.kind !== 'ok') throw new Error('expected ok');
    expect(pressKey(r.calc, '7')!.expr).toBe('7');
    expect(pressKey(r.calc, '×')!.expr).toBe('5×');
    expect(pressKey(r.calc, '²')!.expr).toBe('5²');
  });
});

describe('pressEquals', () => {
  it('produces a result, a prev line and a history entry', () => {
    const r = pressEquals(type('1 2 3 4 × 1 0 0 0'));
    expect(r).toEqual({
      kind: 'ok',
      calc: { expr: '1234000', prev: '1234×1000 =', justEq: true },
      entry: { expr: '1234×1000', res: '1,234,000' },
    });
  });

  it('shows negative results with a display minus', () => {
    const r = pressEquals(type('2 − 5'));
    expect(r.kind === 'ok' && r.calc.expr).toBe('−3');
  });

  it('reports divide-by-zero and invalid input', () => {
    expect(pressEquals(type('5 ÷ 0')).kind).toBe('divideByZero');
    expect(pressEquals(type('5 ÷ 0 . 5')).kind).toBe('ok');
    expect(pressEquals(EMPTY_CALC).kind).toBe('invalid');
    expect(pressEquals(type('−')).kind).toBe('invalid');
    const done = pressEquals(type('1 + 1'));
    if (done.kind !== 'ok') throw new Error('expected ok');
    expect(pressEquals(done.calc).kind).toBe('invalid');
  });
});

describe('display helpers', () => {
  it('live preview only while there is an operation', () => {
    expect(livePreview(type('1 2'))).toBe('');
    expect(livePreview(type('1 2 +'))).toBe('12');
    expect(livePreview(type('1 2 + 3'))).toBe('15');
    expect(livePreview(type('−'))).toBe('');
    expect(livePreview(type('− 5'))).toBe('');
    expect(livePreview(type('2 − 5'))).toBe('−3');
  });

  it('backspace removes a character, or the whole result', () => {
    expect(backspace(type('1 2')).expr).toBe('1');
    expect(backspace(recall({ expr: '1+1', res: '2' })).expr).toBe('');
  });

  it('recall restores a history result', () => {
    expect(recall({ expr: '9−10', res: '-1' })).toEqual({
      expr: '−1',
      prev: '9−10 =',
      justEq: true,
    });
  });

  it('shrinks the font as the expression grows', () => {
    expect(exprFontSize('')).toBe(72);
    expect(exprFontSize('123456789')).toBe(58);
    expect(exprFontSize('1234567890123')).toBe(46);
    expect(exprFontSize('1'.repeat(19))).toBe(34);
  });
});

describe('converter', () => {
  it('converts lengths', () => {
    expect(convert({ value: '1', from: 0, to: 2 })).toBe('0.3937007874');
    expect(convert({ value: '3', from: 3, to: 4 })).toBe('1');
    expect(convert({ value: '', from: 0, to: 1 })).toBe('0');
  });

  it('accepts digits and one decimal point, up to 9 characters', () => {
    expect(converterKey('0', '5')).toBe('5');
    expect(converterKey('12', '3')).toBe('123');
    expect(converterKey('1.5', '.')).toBeNull();
    expect(converterKey('123456789', '1')).toBe('123456789');
    expect(converterKey('1', '+')).toBeNull();
  });
});
