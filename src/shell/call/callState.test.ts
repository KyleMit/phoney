import { describe, expect, it } from 'vitest';
import { callReducer, isCallOpen, newCall, type CallAction, type CallState } from './callState';

const req = { name: 'Grandma', bg: '#f0a', emoji: '👵' };
const run = (s: CallState | null, ...as: CallAction[]) => as.reduce(callReducer, s);

describe('callReducer', () => {
  it('starts in the calling phase with an emoji avatar', () => {
    const c = run(null, { type: 'start', req })!;
    expect(c.phase).toBe('calling');
    expect(c.label).toBe('👵');
    expect(c.big).toBe(84);
    expect(isCallOpen(c)).toBe(true);
  });

  it('falls back to the first letter of the name', () => {
    expect(newCall({ name: 'Zed', bg: '#000' }).label).toBe('Z');
    expect(newCall({ name: 'Zed', bg: '#000', initial: 'ZZ' }).label).toBe('ZZ');
  });

  it('connects once, then ends and clears', () => {
    let c = run(null, { type: 'start', req }, { type: 'connect', now: 1000 });
    expect(c).toMatchObject({ phase: 'connected', t0: 1000 });
    c = callReducer(c, { type: 'connect', now: 2000 });
    expect(c!.t0).toBe(1000);
    c = callReducer(c, { type: 'end' });
    expect(c!.phase).toBe('ended');
    expect(isCallOpen(c)).toBe(false);
    expect(callReducer(c, { type: 'clear' })).toBeNull();
  });

  it('a second call request restores a minimized call instead of replacing it', () => {
    const c = run(null, { type: 'start', req }, { type: 'minimize' });
    expect(isCallOpen(c)).toBe(false);
    const again = callReducer(c, { type: 'start', req: { name: 'Bob', bg: '#000' } });
    expect(again).toMatchObject({ name: 'Grandma', min: false });
  });

  it('toggles controls; video toggles camera once on video', () => {
    let c = run(null, { type: 'start', req }, { type: 'toggle', key: 'muted' });
    expect(c!.muted).toBe(true);
    c = callReducer(c, { type: 'toggle', key: 'video' });
    expect(c).toMatchObject({ video: true, camOff: false });
    c = callReducer(c, { type: 'toggle', key: 'video' });
    expect(c!.camOff).toBe(true);
  });

  it('ignores toggles after the call ended', () => {
    const c = run(null, { type: 'start', req }, { type: 'end' });
    expect(callReducer(c, { type: 'toggle', key: 'muted' })).toBe(c);
  });

  it('keeps the last 14 keypad digits', () => {
    let c = run(null, { type: 'start', req });
    for (let i = 0; i < 20; i++) c = callReducer(c, { type: 'dtmf', key: '5' });
    expect(c!.digits).toBe('5'.repeat(14));
  });
});
