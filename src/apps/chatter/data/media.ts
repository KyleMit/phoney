/** Pretend photos (camera, gallery, photo messages) and the voice-note waveform. */

export interface Scene {
  bg: string;
  /** Big subject emoji. */
  e: string;
  /** Small corner emoji. */
  e2: string;
}

export const SCENES: readonly Scene[] = [
  { bg: 'linear-gradient(160deg,#a8e063,#56ab2f)', e: '🐶', e2: '⚽' },
  { bg: 'linear-gradient(160deg,#89f7fe,#66a6ff)', e: '🏖️', e2: '🐚' },
  { bg: 'linear-gradient(160deg,#fbc2eb,#a6c1ee)', e: '🎂', e2: '🎈' },
  { bg: 'linear-gradient(160deg,#e0eafc,#cfdef3)', e: '⛄', e2: '❄️' },
  { bg: 'linear-gradient(160deg,#fddb92,#d1fdff)', e: '🌻', e2: '🐝' },
  { bg: 'linear-gradient(160deg,#f6d365,#fda085)', e: '🎃', e2: '🍂' },
  { bg: 'linear-gradient(160deg,#4facfe,#00f2fe)', e: '🐠', e2: '🫧' },
  { bg: 'linear-gradient(160deg,#ff9a9e,#fecfef)', e: '🦄', e2: '🌈' },
  { bg: 'linear-gradient(160deg,#c1dfc4,#deecdd)', e: '🦆', e2: '🌿' },
];

/** Voice-note waveform bar heights in px. */
export const VOICE_BARS: readonly number[] = [
  10, 16, 22, 12, 20, 26, 14, 18, 24, 12, 8, 16, 22, 14, 10, 18,
];

/** Voice recordings stop and send themselves at this many seconds. */
export const MAX_RECORDING_SECS = 30;
