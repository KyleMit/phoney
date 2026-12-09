import { describe, expect, it } from 'vitest';
import { applyKeyAction, capNext, dropLast } from './textBuffer';

describe('capNext', () => {
  it.each([
    ['', true],
    ['Hi. ', true],
    ['Wow!  ', true],
    ['ok?\t', true],
    ['line\n', true],
    ['Hi.', false],
    ['hello ', false],
  ])('%j -> %s', (v, want) => expect(capNext(v)).toBe(want));
});

describe('dropLast', () => {
  it('removes whole graphemes', () => {
    expect(dropLast('ab')).toBe('a');
    expect(dropLast('hi 👍🏽')).toBe('hi ');
    expect(dropLast('x👨‍👩‍👧')).toBe('x');
    expect(dropLast('🇺🇸🇫🇷')).toBe('🇺🇸');
    expect(dropLast('')).toBe('');
  });
});

describe('applyKeyAction', () => {
  it('appends characters and text', () => {
    expect(applyKeyAction('a', { type: 'char', ch: 'b' })).toBe('ab');
    expect(applyKeyAction('a', { type: 'text', text: ' 🎉' })).toBe('a 🎉');
  });

  it('adds smart spacing and capitalization around swiped words', () => {
    expect(applyKeyAction('', { type: 'word', word: 'hello' })).toBe('Hello ');
    expect(applyKeyAction('Hello', { type: 'word', word: 'there' })).toBe('Hello there ');
    expect(applyKeyAction('Hello ', { type: 'word', word: 'there' })).toBe('Hello there ');
    expect(applyKeyAction('Hi. ', { type: 'word', word: 'yay' })).toBe('Hi. Yay ');
  });

  it('replaces the last swiped word from the suggestion strip', () => {
    expect(applyKeyAction('I like cat ', { type: 'replaceWord', from: 'cat', to: 'car' })).toBe(
      'I like car ',
    );
    expect(applyKeyAction('Cat ', { type: 'replaceWord', from: 'cat', to: 'car' })).toBe('Car ');
    expect(applyKeyAction('dog ', { type: 'replaceWord', from: 'cat', to: 'car' })).toBe('dog ');
  });

  it('backspace right after a swipe deletes the whole word', () => {
    expect(applyKeyAction('I like cat ', { type: 'deleteWord', word: 'cat' })).toBe('I like ');
    expect(applyKeyAction('I like dog', { type: 'deleteWord', word: 'cat' })).toBe('I like do');
  });

  it('enforces the max length', () => {
    expect(applyKeyAction('abc', { type: 'text', text: 'defg' }, 5)).toBe('abcde');
  });

  it('ignores non-editing actions', () => {
    for (const a of [{ type: 'enter' }, { type: 'more' }, { type: 'theme', bg: '#000' }] as const) {
      expect(applyKeyAction('x', a)).toBe('x');
    }
  });
});
