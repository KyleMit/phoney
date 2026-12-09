import type { KidId } from './kids';
import type { DiaperOption, Milestone, Side } from '../types';

export const SIDES: readonly Side[] = ['L', 'R'];

/** Bottle size stepper (oz). */
export const OZ = { min: 1, max: 12, start: 4 } as const;

export const MILKS: readonly string[] = ['Formula', 'Breast milk', 'Milk'];

/** Diaper choices; the burst shows the last emoji, so "Both" bursts 💩 as in the prototype. */
export const DIAPERS: readonly DiaperOption[] = [
  { type: 'Pee', e: '💧', burst: '💧' },
  { type: 'Poo', e: '💩', burst: '💩' },
  { type: 'Both', e: '💧💩', burst: '💩' },
];

/** Prototype `MS`. */
export const MILESTONES: readonly Milestone[] = [
  { id: 'smile', e: '😊', label: 'First smile' },
  { id: 'head', e: '🙌', label: 'Held head up' },
  { id: 'roll', e: '🔄', label: 'Rolled over' },
  { id: 'sit', e: '🪑', label: 'Sat up' },
  { id: 'word', e: '🗣️', label: 'First word' },
  { id: 'crawl', e: '🐛', label: 'Crawled' },
  { id: 'steps', e: '🚶', label: 'First steps' },
  { id: 'wave', e: '👋', label: 'Waved bye-bye' },
  { id: 'clap', e: '👏', label: 'Clapped hands' },
];

/** Milestones each child has already reached on a fresh phone. */
export const DEFAULT_MILESTONES: Readonly<Record<KidId, readonly string[]>> = {
  baby: ['smile', 'head', 'roll'],
  dolly: ['smile'],
  teddy: ['smile', 'head', 'roll', 'sit', 'wave'],
};
