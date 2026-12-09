import { describe, expect, it } from 'vitest';
import {
  INITIAL_NAV,
  backStep,
  navReducer,
  statusTone,
  topScreen,
  type Nav,
  type NavAction,
} from './nav';

const run = (...actions: NavAction[]): Nav => actions.reduce(navReducer, INITIAL_NAV);

/** Presses Back until Hubbub has nothing left, recording each step's top screen / tab. */
function backTrail(nav: Nav): string[] {
  const trail: string[] = [];
  for (let n = backStep(nav); n; n = backStep(n)) {
    const top = topScreen(n);
    trail.push(
      n.sheet
        ? 'sheet'
        : n.drawer
          ? 'drawer'
          : top
            ? top.name
            : n.comm
              ? `h/${n.comm}`
              : `${n.tab}:${n.feedTab}`,
    );
  }
  return trail;
}

describe('navReducer', () => {
  it('opens a post on top of the current tab', () => {
    const nav = run({ type: 'tab', tab: 'inbox' }, { type: 'openPost', postId: 4, at: 9 });
    expect(topScreen(nav)).toEqual({ name: 'detail', postId: 4, openedAt: 9 });
    expect(backTrail(nav)).toEqual(['inbox:foryou', 'home:foryou']);
  });

  it('comes back to search results from a post opened there', () => {
    const nav = run(
      { type: 'openSearch' },
      { type: 'query', q: 'dino' },
      { type: 'openPost', postId: 5, at: 1 },
    );
    expect(nav.stack.map((s) => s.name)).toEqual(['search', 'detail']);
    const back = navReducer(nav, { type: 'back' });
    expect(topScreen(back)).toEqual({ name: 'search', q: 'dino' });
  });

  it('a new search, post or create replaces what was on top', () => {
    const nav = run({ type: 'openPost', postId: 1, at: 0 }, { type: 'openSearch' });
    expect(nav.stack).toEqual([{ name: 'search', q: '' }]);
    expect(
      run({ type: 'openPost', postId: 1, at: 0 }, { type: 'openPost', postId: 2, at: 0 }).stack,
    ).toHaveLength(1);
    expect(run({ type: 'openSearch' }, { type: 'openCreate', comm: 'space' }).stack).toEqual([
      { name: 'create', comm: 'space' },
    ]);
  });

  it('only a search on top takes a query', () => {
    const nav = run({ type: 'openPost', postId: 1, at: 0 });
    expect(navReducer(nav, { type: 'query', q: 'x' })).toBe(nav);
  });

  it('opening a community clears screens, drawer and sheet', () => {
    const nav = run(
      { type: 'tab', tab: 'you' },
      { type: 'drawer', open: true },
      { type: 'openComm', comm: 'dinos' },
    );
    expect(nav).toMatchObject({ tab: 'home', comm: 'dinos', stack: [], drawer: false });
    expect(backTrail(nav)).toEqual(['home:foryou']);
  });

  it('after posting, shows the For You feed', () => {
    const nav = run(
      { type: 'feedTab', feedTab: 'following' },
      { type: 'openComm', comm: 'space' },
      { type: 'openCreate', comm: 'space' },
      { type: 'posted' },
    );
    expect(nav).toEqual(INITIAL_NAV);
  });

  it('hiding the open post closes it; hiding another just closes the sheet', () => {
    const open = run(
      { type: 'openSearch' },
      { type: 'openPost', postId: 3, at: 0 },
      { type: 'sheet', sheet: { kind: 'more', postId: 3 } },
    );
    const hid = navReducer(open, { type: 'hidden', postId: 3 });
    expect(hid.sheet).toBeNull();
    expect(topScreen(hid)?.name).toBe('search');
    const feed = run({ type: 'sheet', sheet: { kind: 'more', postId: 3 } });
    expect(navReducer(feed, { type: 'hidden', postId: 3 })).toEqual(INITIAL_NAV);
  });
});

describe('backStep', () => {
  it('closes sheet, drawer, screens, community, tab, then Following, then gives up', () => {
    const nav: Nav = {
      ...run({ type: 'feedTab', feedTab: 'following' }, { type: 'openComm', comm: 'snow' }),
      tab: 'home',
      stack: [
        { name: 'search', q: 'snow' },
        { name: 'detail', postId: 6, openedAt: 0 },
      ],
      drawer: true,
      sheet: { kind: 'share', postId: 6 },
    };
    expect(backTrail(nav)).toEqual([
      'drawer',
      'detail',
      'search',
      'h/snow',
      'home:following',
      'home:foryou',
    ]);
    expect(backStep(INITIAL_NAV)).toBeNull();
    expect(navReducer(INITIAL_NAV, { type: 'back' })).toBe(INITIAL_NAV);
  });
});

describe('statusTone', () => {
  it('is light over the coloured community and post headers', () => {
    expect(statusTone(INITIAL_NAV)).toBe('dark');
    expect(statusTone(run({ type: 'openComm', comm: 'snow' }))).toBe('light');
    expect(statusTone(run({ type: 'openPost', postId: 1, at: 0 }))).toBe('light');
    expect(statusTone(run({ type: 'openSearch' }))).toBe('dark');
    expect(statusTone(run({ type: 'tab', tab: 'you' }))).toBe('dark');
  });
});
