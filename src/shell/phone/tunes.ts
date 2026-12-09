import type { TuneId } from './types';

/**
 * Public-domain nursery tunes. Token format: NOTE[:beats], e.g. `G4:2`;
 * `R` is a rest. One beat = 0.36s.
 */
export const TUNES: Record<TuneId, string> = {
  twinkle:
    'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2',
  lamb: 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:3',
  macdonald: 'G4 G4 G4 D4 E4 E4 D4:2 B4 B4 A4 A4 G4:3 R D4 G4 G4 G4 D4 E4 E4 D4:2 B4 B4 A4 A4 G4:3',
  row: 'C4:1.5 C4:1.5 C4 D4:.5 E4:1.5 E4 D4:.5 E4 F4:.5 G4:3 C5:.5 C5:.5 C5:.5 G4:.5 G4:.5 G4:.5 E4:.5 E4:.5 E4:.5 C4:.5 C4:.5 C4:.5 G4 F4:.5 E4 D4:.5 C4:3',
  birthday:
    'G4:.75 G4:.25 A4 G4 C5 B4:2 G4:.75 G4:.25 A4 G4 D5 C5:2 G4:.75 G4:.25 G5 E5 C5 B4 A4:2 F5:.75 F5:.25 E5 C5 D5 C5:3',
  bus: 'C4 F4 F4:.5 F4:.5 F4 A4 C5 A4 F4:2 G4 E4 C4:2 C5 A4 F4:2 C4 F4 F4:.5 F4:.5 F4 A4 C5 A4 F4:2 G4:2 C4 C4 F4:3',
  spider:
    'G4:.5 C5 C5:.5 C5 D5:.5 E5:1.5 E5 E5:.5 D5 C5:.5 D5 E5:.5 C5:3 E5:1.5 E5 F5:.5 G5:1.5 G5:1.5 F5 E5:.5 F5 G5:.5 E5:3',
  lullaby:
    'E4:.5 E4:.5 G4:2 E4:.5 E4:.5 G4:2 E4:.5 G4:.5 C5 B4:1.5 A4:.5 A4 G4:2 D4:.5 E4:.5 F4 D4:2 D4:.5 E4:.5 F4:2 D4:.5 F4:.5 B4 A4 G4 B4 C5:3',
};

export const BEAT_SECONDS = 0.36;

const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Frequency in Hz for a note like `A4`, `C#5`, `Bb3` (A4 = 440). Unknown -> 440. */
export function noteFreq(note: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(note);
  if (!m) return 440;
  const base = SEMITONE[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const midi = (parseInt(m[3]!, 10) + 1) * 12 + base;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export interface TuneNote {
  /** Hz, or null for a rest. */
  freq: number | null;
  /** Start time in seconds from the beginning of the tune. */
  at: number;
  /** Length in seconds. */
  dur: number;
}

export function parseTune(seq: string, beat = BEAT_SECONDS): { notes: TuneNote[]; total: number } {
  let t = 0;
  const notes: TuneNote[] = [];
  for (const tok of seq.trim().split(/\s+/)) {
    const [name = 'R', beats] = tok.split(':');
    const dur = (parseFloat(beats ?? '') || 1) * beat;
    notes.push({ freq: name === 'R' ? null : noteFreq(name), at: t, dur });
    t += dur;
  }
  return { notes, total: t };
}
