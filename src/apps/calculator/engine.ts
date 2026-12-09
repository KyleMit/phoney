/**
 * Calculator logic, free of React: expression entry rules, a small
 * recursive-descent evaluator (no eval/Function, so it runs under a strict CSP),
 * number formatting and the length converter.
 * Ported from Calculator.dc.html.
 */

export const OPS = ['+', '−', '×', '÷'] as const;
export type Op = (typeof OPS)[number];
export type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
export type SciKey = '√' | 'π' | '²' | '^' | '!';
export type CalcKey = Digit | Op | SciKey | '.' | '%' | '()';

export const MAX_EXPR = 40;
export const MAX_HISTORY = 30;

export interface Calc {
  /** What's on screen, using display operators (− × ÷). */
  expr: string;
  /** The expression that produced the current result, e.g. "2+3 =". */
  prev: string;
  /** True right after "=": the next digit starts a new expression. */
  justEq: boolean;
}

export interface HistoryEntry {
  expr: string;
  /** Formatted result, with thousands separators. */
  res: string;
}

export const EMPTY_CALC: Calc = { expr: '', prev: '', justEq: false };

const isDigit = (k: string): k is Digit => k.length === 1 && k >= '0' && k <= '9';
const isOp = (k: string): k is Op => (OPS as readonly string[]).includes(k);
const countOpen = (e: string) => (e.match(/\(/g)?.length ?? 0) - (e.match(/\)/g)?.length ?? 0);

/** Ends with something a following number would multiply (2π, (1)2, 3!4). */
const ENDS_VALUE = /[\d)%π!²]$/;
/** Ends with something a postfix operator (%, ², !, ^) can apply to. */
const ENDS_OPERAND = /[\d)π]$/;

/**
 * Applies one key to the expression. Returns null when the key isn't allowed
 * here (the app shakes and buzzes), mirroring the prototype's input rules.
 */
export function pressKey(c: Calc, k: CalcKey): Calc | null {
  // After "=", operators and postfix keys continue from the result; anything else starts over.
  const continues = isOp(k) || k === '%' || k === '²' || k === '!' || k === '^';
  let e = c.justEq && !continues ? '' : c.expr;
  const last = e.slice(-1);

  if (isDigit(k)) {
    if (/[)%π!²]$/.test(e)) e += '×';
    e += k;
  } else if (k === '.') {
    if (/[)%π!²]$/.test(e)) e += '×';
    const num = /[\d.e]*$/.exec(e)![0];
    if (num.includes('.') || num.includes('e')) return null;
    if (!num) e += '0';
    e += '.';
  } else if (isOp(k)) {
    if (!e || e === '−') {
      if (k !== '−') return null;
      e = '−';
    } else if (isOp(last)) {
      const head = e.slice(0, -1);
      if (/[(^]$/.test(head) && k !== '−') return null;
      e = head + k;
    } else if (last === '√' || (/[(^]$/.test(e) && k !== '−')) {
      return null;
    } else {
      e += k;
    }
  } else if (k === '%' || k === '²' || k === '!' || k === '^') {
    if (!ENDS_OPERAND.test(e)) return null;
    e += k;
  } else if (k === '()') {
    if (countOpen(e) > 0 && ENDS_VALUE.test(e)) e += ')';
    else e += ENDS_VALUE.test(e) ? '×(' : '(';
  } else if (k === '√') {
    e += ENDS_VALUE.test(e) ? '×√(' : '√(';
  } else if (k === 'π') {
    e += ENDS_VALUE.test(e) ? '×π' : 'π';
  }

  if (e.length > MAX_EXPR) return null;
  return { expr: e, prev: c.prev, justEq: false };
}

export function backspace(c: Calc): Calc {
  return { ...c, expr: c.justEq ? '' : c.expr.slice(0, -1), justEq: false };
}

export type EqualsResult =
  { kind: 'ok'; calc: Calc; entry: HistoryEntry } | { kind: 'invalid' } | { kind: 'divideByZero' };

export function pressEquals(c: Calc): EqualsResult {
  if (!c.expr || c.justEq) return { kind: 'invalid' };
  if (/÷0(?![.\d])/.test(c.expr)) return { kind: 'divideByZero' };
  const v = evaluate(c.expr);
  const res = v === null ? null : formatNumber(v);
  if (res === null) return { kind: 'invalid' };
  return {
    kind: 'ok',
    calc: { expr: toDisplay(res), prev: `${c.expr} =`, justEq: true },
    entry: { expr: c.expr, res },
  };
}

/** Puts a history entry back on screen as a result. */
export function recall(h: HistoryEntry): Calc {
  return { expr: toDisplay(h.res), prev: `${h.expr} =`, justEq: true };
}

/** The grey running answer under the expression ('' when there's nothing useful to show). */
export function livePreview(c: Calc): string {
  if (c.justEq || !/[+−×÷%√π²!^]/.test(c.expr)) return '';
  const v = evaluate(c.expr);
  const f = v === null ? null : formatNumber(v);
  if (f === null) return '';
  const shown = f.replace(/-/g, '−');
  return shown === c.expr ? '' : shown;
}

/** Expression font size: shrinks as the expression grows. */
export function exprFontSize(expr: string): number {
  const len = (expr || '0').length;
  return len > 18 ? 34 : len > 12 ? 46 : len > 8 ? 58 : 72;
}

/** Formatted result → expression text (no separators, display minus). */
function toDisplay(res: string): string {
  return res.replace(/,/g, '').replace(/-/g, '−');
}

export function formatNumber(n: number): string | null {
  if (!Number.isFinite(n)) return null;
  if (Math.abs(n) >= 1e15 || (Math.abs(n) < 1e-9 && n !== 0)) {
    return n.toExponential(6).replace('+', '');
  }
  const r = Math.round(n * 1e10) / 1e10 || 0; // `|| 0` folds -0 into 0
  return r.toLocaleString('en-US', { maximumFractionDigits: 10 });
}

export function factorial(n: number): number {
  if (n < 0 || n > 170 || n % 1) return NaN;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/* ---------- evaluator ---------- */

class ParseError extends Error {}

/**
 * Grammar (display operators):
 *   expr    = term (('+' | '−') term)*
 *   term    = unary (('×' | '÷') unary)*
 *   unary   = '−' unary | power
 *   power   = postfix ('^' unary)?          right-associative; 2^−1 works
 *   postfix = primary ('%' | '²' | '!')*    50% = 0.5
 *   primary = number | 'π' | '√' primary | '(' expr ')'
 */
class Parser {
  private i = 0;
  constructor(private readonly s: string) {}

  parse(): number {
    const v = this.expr();
    if (this.i !== this.s.length) throw new ParseError();
    return v;
  }

  private eat(ch: string): boolean {
    if (this.s[this.i] !== ch) return false;
    this.i++;
    return true;
  }

  private expr(): number {
    let v = this.term();
    for (;;) {
      if (this.eat('+')) v += this.term();
      else if (this.eat('−')) v -= this.term();
      else return v;
    }
  }

  private term(): number {
    let v = this.unary();
    for (;;) {
      if (this.eat('×')) v *= this.unary();
      else if (this.eat('÷')) v /= this.unary();
      else return v;
    }
  }

  private unary(): number {
    return this.eat('−') ? -this.unary() : this.power();
  }

  private power(): number {
    const base = this.postfix();
    return this.eat('^') ? base ** this.unary() : base;
  }

  private postfix(): number {
    let v = this.primary();
    for (;;) {
      if (this.eat('%')) v /= 100;
      else if (this.eat('²')) v *= v;
      else if (this.eat('!')) v = factorial(v);
      else return v;
    }
  }

  private primary(): number {
    if (this.eat('π')) return Math.PI;
    if (this.eat('√')) return Math.sqrt(this.primary());
    if (this.eat('(')) {
      const v = this.expr();
      if (!this.eat(')')) throw new ParseError();
      return v;
    }
    const m = /^\d+(?:\.\d*)?(?:e[−-]?\d+)?/.exec(this.s.slice(this.i));
    if (!m) throw new ParseError();
    this.i += m[0].length;
    return Number(m[0].replace('−', '-'));
  }
}

/**
 * Evaluates a display expression, forgiving an unfinished tail the way the
 * prototype did: trailing operators are dropped and open parentheses closed.
 * Returns null for anything that isn't a finite number.
 */
export function evaluate(expr: string): number | null {
  const s = expr.replace(/[+−×÷.(√^]+$/, '');
  if (!s) return null;
  try {
    const v = new Parser(s + ')'.repeat(Math.max(0, countOpen(s)))).parse();
    return Number.isFinite(v) ? v : null;
  } catch (err) {
    if (err instanceof ParseError) return null;
    throw err;
  }
}

/* ---------- length converter ---------- */

/** [label, centimetres per unit] */
export const UNITS = [
  ['cm', 1],
  ['m', 100],
  ['in', 2.54],
  ['ft', 30.48],
  ['yd', 91.44],
] as const;

export interface Converter {
  value: string;
  from: number;
  to: number;
}

export const DEFAULT_CONVERTER: Converter = { value: '1', from: 0, to: 2 };

/** Digit or "." typed into the converter; null when not allowed. */
export function converterKey(value: string, k: CalcKey): string | null {
  if (isDigit(k)) return value === '0' ? k : (value + k).slice(0, 9);
  if (k === '.') return value.includes('.') ? null : value + '.';
  return null;
}

export function convert({ value, from, to }: Converter): string {
  const n = parseFloat(value) || 0;
  return formatNumber((n * UNITS[from]![1]) / UNITS[to]![1]) ?? '0';
}
