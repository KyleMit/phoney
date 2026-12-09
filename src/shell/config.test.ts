import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, parseShellConfig } from './config';

describe('parseShellConfig', () => {
  it('defaults', () => expect(parseShellConfig('')).toEqual(DEFAULT_CONFIG));
  it('reads options', () =>
    expect(parseShellConfig('?wallpaper=Night&statusBar=0&sounds=false')).toEqual({
      wallpaper: 'Night',
      statusBar: false,
      sounds: false,
    }));
  it('ignores unknown wallpapers', () =>
    expect(parseShellConfig('?wallpaper=Nope').wallpaper).toBe('Geometric'));
});
