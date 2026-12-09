import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isOutfit,
  isProgress,
  isRoom,
  isSettings,
  isWallet,
  outfitStore,
  progressStore,
  roomStore,
  walletStore,
} from './store';

const save = (name: string, d: unknown) =>
  localStorage.setItem(`phoney:mochi.${name}`, JSON.stringify({ v: 1, d }));

afterEach(() => {
  vi.useRealTimers();
});

describe('validation', () => {
  it('accepts good values and partial ones (defaults fill the gaps)', () => {
    expect(isWallet({ socks: 3, scarves: 0 })).toBe(true);
    expect(isWallet({ socks: 3 })).toBe(true);
    expect(isRoom({ owned: ['plant', 'mystery'], garden: true })).toBe(true);
    expect(isOutfit({ color: '#cfeedd', hat: '👑' })).toBe(true);
    expect(isOutfit({ color: '#ffd6c7', hat: '' })).toBe(true);
    expect(isProgress({ sessions: 2, earned: 8, focus: null })).toBe(true);
    expect(isProgress({ sessions: 2, earned: 8, focus: { end: 123, secs: 30 } })).toBe(true);
    expect(isSettings({ focusSecs: 300, mute: true })).toBe(true);
  });

  it('rejects corrupt values', () => {
    expect(isWallet(null)).toBe(false);
    expect(isWallet([])).toBe(false);
    expect(isWallet({ socks: -1 })).toBe(false);
    expect(isWallet({ socks: 1.5 })).toBe(false);
    expect(isWallet({ socks: '3' })).toBe(false);
    expect(isRoom({ owned: 'plant' })).toBe(false);
    expect(isRoom({ owned: [1] })).toBe(false);
    expect(isOutfit({ color: 'red' })).toBe(false);
    expect(isOutfit({ hat: '🦄' })).toBe(false);
    expect(isProgress({ focus: { end: 'soon', secs: 30 } })).toBe(false);
    expect(isProgress({ focus: { end: 5, secs: 45 } })).toBe(false);
    expect(isSettings({ focusSecs: 10 })).toBe(false);
    expect(isSettings({ mute: 'yes' })).toBe(false);
  });
});

describe('stores', () => {
  it('start a new Mochi with 15 socks, a plant and no hat', () => {
    expect(walletStore.get()).toEqual({ socks: 15, scarves: 0 });
    expect(roomStore.get()).toEqual({ owned: ['plant'], garden: false });
    expect(outfitStore.get()).toEqual({ color: '#ffd6c7', hat: '' });
    expect(progressStore.get()).toEqual({ sessions: 0, earned: 0, focus: null });
  });

  it('fall back to the defaults for corrupt data', () => {
    save('wallet', { socks: 'lots' });
    expect(walletStore.get()).toEqual({ socks: 15, scarves: 0 });
    save('room', { owned: [{ id: 'plant' }] });
    expect(roomStore.get().owned).toEqual(['plant']);
  });

  it('progress clamps a saved session that ends too far ahead', () => {
    vi.useFakeTimers({ now: 1_000_000 });
    save('progress', { sessions: 1, earned: 5, focus: { end: 9e15, secs: 60 } });
    expect(progressStore.get()).toEqual({
      sessions: 1,
      earned: 5,
      focus: { end: 1_060_000, secs: 60 },
    });
  });
});
