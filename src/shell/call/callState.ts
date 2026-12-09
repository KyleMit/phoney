import type { CallLogEntry, CallRequest, DtmfKey } from '../phone/types';

export type CallPhase = 'calling' | 'connected' | 'ended';
export type CallToggle = 'speaker' | 'muted' | 'keypad' | 'held' | 'video';

export interface CallState {
  id?: string;
  name: string;
  bg: string;
  fg: string;
  /** Avatar text: emoji, initial, or first letter of the name. */
  label: string;
  /** Avatar font size (emoji are drawn larger). */
  big: number;
  isEmoji: boolean;
  video: boolean;
  phase: CallPhase;
  /** When the call connected (ms epoch), 0 while calling. */
  t0: number;
  speaker: boolean;
  muted: boolean;
  keypad: boolean;
  held: boolean;
  camOff: boolean;
  digits: string;
  /** Minimized to the status-bar pill. */
  min: boolean;
}

export type CallAction =
  | { type: 'start'; req: CallRequest }
  | { type: 'connect'; now: number }
  | { type: 'end' }
  | { type: 'clear' }
  | { type: 'minimize' }
  | { type: 'restore' }
  | { type: 'toggle'; key: CallToggle }
  | { type: 'dtmf'; key: DtmfKey };

export function newCall(c: CallRequest): CallState {
  const label = c.emoji || c.initial || (c.name || '?')[0]!;
  return {
    id: c.id,
    name: c.name || 'Unknown',
    bg: c.bg || '#5c9dff',
    fg: '#ffffff',
    label,
    big: c.emoji ? 84 : 64,
    isEmoji: !!c.emoji,
    video: !!c.video,
    phase: 'calling',
    t0: 0,
    speaker: false,
    muted: false,
    keypad: false,
    held: false,
    camOff: false,
    digits: '',
    min: false,
  };
}

export function logEntry(call: CallState, at: number): CallLogEntry {
  return {
    id: call.id,
    name: call.name,
    bg: call.bg,
    label: call.label,
    emoji: call.isEmoji,
    dir: 'out',
    video: call.video,
    at,
  };
}

/** A call that is on screen (not minimized, not just ended). */
export function isCallOpen(c: CallState | null): boolean {
  return !!c && !c.min && c.phase !== 'ended';
}

export function callReducer(c: CallState | null, a: CallAction): CallState | null {
  switch (a.type) {
    case 'start':
      // One call at a time: a second request just brings the current call back.
      if (c) return c.min ? { ...c, min: false } : c;
      return newCall(a.req);
    case 'connect':
      return c && c.phase === 'calling' ? { ...c, phase: 'connected', t0: a.now } : c;
    case 'end':
      return c && c.phase !== 'ended' ? { ...c, phase: 'ended', min: false, keypad: false } : c;
    case 'clear':
      return null;
    case 'minimize':
      return c ? { ...c, min: true } : c;
    case 'restore':
      return c ? { ...c, min: false } : c;
    case 'toggle': {
      if (!c || c.phase === 'ended') return c;
      if (a.key === 'video') return c.video ? { ...c, camOff: !c.camOff } : { ...c, video: true };
      return { ...c, [a.key]: !c[a.key] };
    }
    case 'dtmf':
      return c ? { ...c, digits: (c.digits + a.key).slice(-14) } : c;
  }
}
