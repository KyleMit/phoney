import type { DtmfKey, SoundName, TuneId } from './types';
import { TUNES, parseTune } from './tunes';

/** Dual-tone keypad frequencies (Hz). */
export const DTMF_FREQ: Record<DtmfKey, readonly [number, number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
};

interface ToneOpts {
  type?: OscillatorType;
  /** Glide to this frequency over the tone. */
  to?: number;
  vol?: number;
  /** Start offset in seconds. */
  at?: number;
  /** Attack time in seconds. */
  att?: number;
}

type AudioContextCtor = typeof AudioContext;

/**
 * All of Phoney's sound: synthesized with one shared Web Audio context
 * (no audio files). Tones are scheduled on the audio clock, so nothing
 * blocks the main thread.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private tuneNodes: OscillatorNode[] = [];
  private tuneTimer: ReturnType<typeof setTimeout> | undefined;
  private enabled = true;

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on) this.stopTune();
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Create/resume the context. Browsers only allow this during a user
   * gesture, so the shell calls it from a global pointer/touch listener.
   */
  unlock(): void {
    const c = this.context();
    if (c && c.state !== 'running') c.resume().catch(() => {});
  }

  /** Pause the audio clock while the page is hidden (saves battery). */
  suspend(): void {
    if (this.ctx?.state === 'running') this.ctx.suspend().catch(() => {});
  }

  private context(): AudioContext | null {
    if (!this.ctx) {
      const w = window as unknown as {
        AudioContext?: AudioContextCtor;
        webkitAudioContext?: AudioContextCtor;
      };
      const Ctor = w.AudioContext ?? w.webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private tone(freq: number, dur: number, o: ToneOpts = {}): OscillatorNode | null {
    const c = this.context();
    if (!c || !this.master) return null;
    const t = c.currentTime + (o.at ?? 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol ?? 0.1, t + (o.att ?? 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
    return osc;
  }

  play(name: SoundName): void {
    if (!this.enabled) return;
    try {
      this.synth(name);
    } catch {
      /* audio is best-effort */
    }
  }

  private synth(name: SoundName): void {
    const tone = this.tone.bind(this);
    switch (name) {
      case 'key':
        tone(1500, 0.035, { type: 'triangle', vol: 0.05 });
        return;
      case 'tap':
        tone(880, 0.05, { vol: 0.07 });
        return;
      case 'nav':
        tone(640, 0.05, { vol: 0.06 });
        return;
      case 'pop':
        tone(420, 0.09, { to: 900, vol: 0.15 });
        return;
      case 'recv':
        tone(988, 0.12, { vol: 0.11 });
        tone(1319, 0.16, { vol: 0.1, at: 0.1 });
        return;
      case 'open':
        tone(520, 0.12, { to: 780, vol: 0.06 });
        return;
      case 'swipe':
        tone(700, 0.09, { to: 1200, vol: 0.07, type: 'triangle' });
        return;
      case 'success':
        [523, 659, 784, 1047].forEach((f, i) =>
          tone(f, 0.18, { at: i * 0.09, vol: 0.1, type: 'triangle' }),
        );
        return;
      case 'coin':
        tone(988, 0.07, { vol: 0.08, type: 'square' });
        tone(1319, 0.2, { at: 0.07, vol: 0.07, type: 'square' });
        return;
      case 'error':
        tone(220, 0.18, { vol: 0.09, type: 'sawtooth' });
        return;
      case 'boing':
        tone(300, 0.25, { to: 700, vol: 0.13 });
        return;
      case 'toggle':
        tone(1100, 0.04, { vol: 0.06 });
        return;
      case 'notify':
        tone(880, 0.1, { vol: 0.1 });
        tone(1175, 0.14, { at: 0.12, vol: 0.1 });
        return;
      case 'ring':
        [659, 784, 1047, 784, 659, 784, 1047, 784].forEach((f, i) =>
          tone(f, 0.14, { at: i * 0.15, vol: 0.11, type: 'triangle' }),
        );
        return;
      case 'ringback':
        tone(440, 1.0, { vol: 0.05 });
        tone(480, 1.0, { vol: 0.05 });
        return;
      case 'end':
        tone(480, 0.15, { vol: 0.08 });
        tone(360, 0.2, { at: 0.16, vol: 0.08 });
        return;
      case 'alarm':
        [0, 0.25, 0.5, 0.75].forEach((at) => tone(1046, 0.16, { at, vol: 0.1, type: 'square' }));
        return;
      case 'shutter':
        tone(1800, 0.04, { vol: 0.08, type: 'square' });
        tone(900, 0.06, { at: 0.05, vol: 0.07, type: 'square' });
        return;
      case 'babble': {
        const base = 260 + Math.random() * 160;
        for (let i = 0; i < 9; i++) {
          tone(base * (0.8 + Math.random() * 0.6), 0.09, {
            at: i * 0.13,
            vol: 0.07,
            type: i % 2 ? 'triangle' : 'square',
          });
        }
        return;
      }
      case 'whoosh':
        tone(300, 0.3, { to: 1400, vol: 0.06, type: 'triangle' });
        return;
      default: {
        const key = name.slice(5) as DtmfKey;
        const f = DTMF_FREQ[key];
        if (f) {
          tone(f[0], 0.16, { vol: 0.06 });
          tone(f[1], 0.16, { vol: 0.06 });
        }
      }
    }
  }

  /** Plays a tune; returns its length in seconds. `onEnd` fires even when muted. */
  playTune(id: TuneId, onEnd?: () => void): number {
    this.stopTune();
    const { notes, total } = parseTune(TUNES[id] ?? TUNES.twinkle);
    if (this.enabled && this.context()) {
      for (const n of notes) {
        if (n.freq === null) continue;
        const osc = this.tone(n.freq, n.dur * 0.95, {
          at: n.at,
          vol: 0.12,
          type: 'triangle',
          att: 0.015,
        });
        if (osc) this.tuneNodes.push(osc);
      }
    }
    this.tuneTimer = setTimeout(
      () => {
        this.tuneNodes = [];
        onEnd?.();
      },
      total * 1000 + 120,
    );
    return total;
  }

  stopTune(): void {
    clearTimeout(this.tuneTimer);
    for (const o of this.tuneNodes) {
      try {
        o.stop();
      } catch {
        /* already stopped */
      }
    }
    this.tuneNodes = [];
  }
}
