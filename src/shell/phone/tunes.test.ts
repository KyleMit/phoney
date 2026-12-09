import { describe, expect, it } from 'vitest';
import { TUNES, noteFreq, parseTune } from './tunes';

describe('noteFreq', () => {
  it('maps notes to equal-tempered frequencies', () => {
    expect(noteFreq('A4')).toBeCloseTo(440);
    expect(noteFreq('C4')).toBeCloseTo(261.63, 1);
    expect(noteFreq('C#4')).toBeCloseTo(277.18, 1);
    expect(noteFreq('Bb3')).toBeCloseTo(233.08, 1);
    expect(noteFreq('nope')).toBe(440);
  });
});

describe('parseTune', () => {
  it('lays notes out back to back with beat lengths', () => {
    const { notes, total } = parseTune('C4 R:2 G4:.5', 1);
    expect(notes.map((n) => [n.at, n.dur])).toEqual([
      [0, 1],
      [1, 2],
      [3, 0.5],
    ]);
    expect(notes[1]!.freq).toBeNull();
    expect(total).toBe(3.5);
  });

  it('parses every built-in tune', () => {
    for (const seq of Object.values(TUNES)) {
      const { notes, total } = parseTune(seq);
      expect(notes.length).toBeGreaterThan(10);
      expect(total).toBeGreaterThan(5);
      expect(notes.every((n) => n.freq === null || (n.freq > 200 && n.freq < 1000))).toBe(true);
    }
  });
});
