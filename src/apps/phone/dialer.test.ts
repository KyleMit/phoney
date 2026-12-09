import { describe, expect, it } from 'vitest';
import { MAX_DIGITS, appendDigit, fmtNum, numFontSize, randomNumber } from './dialer';

describe('fmtNum', () => {
  it.each([
    ['', ''],
    ['5', '5'],
    ['555', '555'],
    ['5552', '(555) 2'],
    ['555201', '(555) 201'],
    ['5552014', '(555) 201-4'],
    ['5552014477', '(555) 201-4477'],
    ['15552014477', '1 (555) 201-4477'],
    ['155520144771', '155520144771'],
    ['*123#', '*123#'],
    ['5552#', '5552#'],
  ])('%j -> %j', (digits, want) => {
    expect(fmtNum(digits)).toBe(want);
  });
});

describe('numFontSize', () => {
  it('shrinks once the number is longer than 11 characters', () => {
    expect(numFontSize('15552014477')).toBe(36);
    expect(numFontSize('155520144771')).toBe(28);
  });
});

describe('appendDigit', () => {
  it('appends until the number is full', () => {
    expect(appendDigit('55', '5')).toBe('555');
    const full = '1'.repeat(MAX_DIGITS);
    expect(appendDigit(full, '2')).toBe(full);
  });
});

describe('randomNumber', () => {
  it('makes a ten-digit 555 number', () => {
    expect(randomNumber(() => 0)).toBe('5551000000');
    expect(randomNumber(() => 0.9999999)).toBe('5559999998');
    expect(randomNumber()).toMatch(/^555\d{7}$/);
  });
});
