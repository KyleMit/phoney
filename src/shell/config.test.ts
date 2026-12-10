import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, parseShellConfig } from './config';

describe('parseShellConfig', () => {
  it('defaults', () => expect(parseShellConfig('')).toEqual(DEFAULT_CONFIG));
  it('reads options', () =>
    expect(parseShellConfig('?wallpaper=Night&statusBar=0&sounds=false&lock=0')).toEqual({
      wallpaper: 'Night',
      statusBar: false,
      sounds: false,
      lock: false,
    }));
  it('retains an explicit Geometric override', () =>
    expect(parseShellConfig('?wallpaper=Geometric').wallpaper).toBe('Geometric'));
  it.each(['Nope', 'constructor', '__proto__'])('ignores the unknown wallpaper %s', (wallpaper) =>
    expect(parseShellConfig(`?wallpaper=${wallpaper}`).wallpaper).toBeUndefined(),
  );
});
