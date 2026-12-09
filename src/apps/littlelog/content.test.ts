import { describe, expect, it } from 'vitest';
import { icons } from './icons';
import { KIDS } from './data/kids';
import { LOG_TITLES, SEED_LOG, TABS, TILE_ROWS } from './data/home';
import { DEFAULT_MILESTONES, DIAPERS, MILESTONES } from './data/logs';
import { ROUTINE } from './data/plans';
import { REPORTS, WEEKDAYS } from './data/reports';
import { reportBars, reportFor } from './reports';
import { BUBBLES, BURST, burstBits } from './fx';
import { LOG_KINDS } from './types';

const unique = (xs: readonly string[]) => new Set(xs).size === xs.length;

describe('content', () => {
  it('has a tile, a title and pretend history for every log', () => {
    const kinds = TILE_ROWS.flat().map((t) => t.kind);
    expect(unique(kinds)).toBe(true);
    expect(new Set(kinds)).toEqual(new Set(Object.keys(LOG_TITLES)));
    for (const k of LOG_KINDS) expect(SEED_LOG[k]).toHaveLength(2);
  });

  it('only uses icons listed in icons.ts', () => {
    const used = [...TILE_ROWS.flat().map((t) => t.icon), ...TABS.map((t) => t.icon)];
    for (const name of used) expect(icons).toContain(name);
  });

  it('has unique ids, and default milestones that exist', () => {
    expect(unique(KIDS.map((k) => k.id))).toBe(true);
    expect(unique(MILESTONES.map((m) => m.id))).toBe(true);
    expect(unique(ROUTINE.map((r) => r.id))).toBe(true);
    expect(unique(DIAPERS.map((d) => d.type))).toBe(true);
    const ids = MILESTONES.map((m) => m.id);
    for (const k of KIDS) for (const id of DEFAULT_MILESTONES[k.id]) expect(ids).toContain(id);
  });
});

describe('reports', () => {
  it('builds a bar per weekday that grow in one after another', () => {
    const bars = reportBars(reportFor('feed'));
    expect(bars).toHaveLength(WEEKDAYS.length);
    expect(bars[0]).toEqual({ h: 70, color: '#ff7a45', label: 'M', delay: '0.00' });
    expect(bars[6]).toEqual({ h: 85, color: '#ff7a45', label: 'S', delay: '0.30' });
    for (const r of REPORTS) expect(r.bars).toHaveLength(7);
  });

  it('keeps bars inside the chart', () => {
    const bars = reportBars({ ...REPORTS[0]!, bars: [-5, 140] });
    expect(bars.map((b) => b.h)).toEqual([0, 100]);
  });
});

describe('effects', () => {
  it('bursts evenly in a circle', () => {
    expect(BURST).toHaveLength(10);
    expect(BURST[0]).toEqual({ dx: 130, dy: 0 });
    // `+ 0` turns -0 into 0
    expect(burstBits(4, 10).map((b) => [b.dx + 0, b.dy + 0])).toEqual([
      [10, 0],
      [0, 10],
      [-10, 0],
      [0, -10],
    ]);
  });

  it('spreads the bath bubbles across the screen', () => {
    expect(BUBBLES).toHaveLength(8);
    expect(BUBBLES[3]).toEqual({ x: 41, size: 24, dur: '3.9', delay: '1.05' });
  });
});
