import { describe, expect, it } from 'vitest';
import { HIVE, RANKS, VALID_WORDS } from './data/hive';
import { foundLabel, judgeGuess, rankIndex, scoreOf, wordScore } from './hive';

const VALID = new Set(VALID_WORDS);

describe('scoring', () => {
  it('3-letter words score 1, longer words a point a letter', () => {
    expect(wordScore('EAT')).toBe(1);
    expect(wordScore('PLAY')).toBe(4);
    expect(scoreOf([])).toBe(0);
    expect(scoreOf(['EAT', 'PLAY', 'PLANET'])).toBe(11);
  });

  it('ranks go up every 4 points and stop at the top', () => {
    expect(RANKS[rankIndex(0)]).toBe('Beginner');
    expect(RANKS[rankIndex(3)]).toBe('Beginner');
    expect(RANKS[rankIndex(4)]).toBe('Good Start');
    expect(RANKS[rankIndex(11)]).toBe('Moving Up');
    expect(RANKS[rankIndex(500)]).toBe('Genius');
  });

  it('labels the found list', () => {
    expect(foundLabel(0)).toBe('Your words will show up here');
    expect(foundLabel(1)).toBe('You have found 1 word');
    expect(foundLabel(3)).toBe('You have found 3 words');
  });
});

describe('judgeGuess', () => {
  it('too short keeps the letters and shakes', () => {
    expect(judgeGuess('PA', [], VALID)).toEqual({
      sound: 'error',
      msg: 'Too short',
      shake: true,
      clear: false,
    });
  });

  it('a word already found shakes and clears', () => {
    expect(judgeGuess('PLAY', ['PLAY'], VALID)).toMatchObject({
      sound: 'error',
      msg: 'Already found',
      shake: true,
      clear: true,
    });
  });

  it('a new word is added, with praise by length', () => {
    expect(judgeGuess('EAT', [], VALID)).toEqual({
      sound: 'coin',
      msg: 'Good! +1',
      shake: false,
      clear: true,
      add: 'EAT',
    });
    expect(judgeGuess('PLAY', [], VALID)).toMatchObject({ sound: 'coin', msg: 'Nice! +4' });
    expect(judgeGuess('PLANT', [], VALID)).toMatchObject({ sound: 'success', msg: 'Nice! +5' });
    expect(judgeGuess('PLANET', [], VALID)).toMatchObject({
      sound: 'success',
      msg: 'Amazing! +6',
      add: 'PLANET',
    });
  });

  it('any other guess still gets encouragement', () => {
    expect(judgeGuess('PPP', [], VALID)).toEqual({
      sound: 'pop',
      msg: 'Good try! 🌟',
      shake: false,
      clear: true,
    });
  });

  it('every word in the list uses the centre letter', () => {
    for (const w of VALID_WORDS) expect(w).toContain(HIVE.center);
  });
});
