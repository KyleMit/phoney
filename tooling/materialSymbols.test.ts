import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildIconModule, collectIconNames } from './materialSymbols';

const svg = (d: string) => `<svg viewBox="0 -960 960 960"><path d="${d}"/></svg>`;

describe('materialSymbols plugin', () => {
  const a = mkdtempSync(path.join(tmpdir(), 'ms-a-'));
  const b = mkdtempSync(path.join(tmpdir(), 'ms-b-'));
  writeFileSync(path.join(a, 'star.svg'), svg('M1'));
  writeFileSync(path.join(b, 'star.svg'), svg('M2'));
  writeFileSync(path.join(b, 'star-fill.svg'), svg('M3'));
  writeFileSync(path.join(b, 'dot.svg'), svg('M4'));

  it('collects, dedupes and sorts names from icons.ts files', () => {
    const f = path.join(a, 'icons.ts');
    writeFileSync(f, "export const icons = ['star', 'dot', \"star\"] as const;");
    expect(collectIconNames([f])).toEqual(['dot', 'star']);
  });

  it('prefers earlier dirs and falls back to the outline when there is no fill', () => {
    const mod = buildIconModule(['star', 'dot'], [a, b]);
    expect(mod).toContain('"star": ["M1", "M3"]');
    expect(mod).toContain('"dot": ["M4", "M4"]');
  });

  it('fails the build on unknown names', () => {
    expect(() => buildIconModule(['nope'], [a, b])).toThrow(/Unknown icon name\(s\): nope/);
  });
});
