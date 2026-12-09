/**
 * Where Hubbub is (no React): the bottom tab, the For You / Following feed,
 * a community page, the screens opened on top (search, a post, create) and
 * the drawer / bottom sheet. `backStep` is what nav Back does.
 */
import type { StatusTone } from '@/shell/phone/types';
import type { CommunityId } from './data/communities';
import type { FeedTab } from './feed';
import type { SheetKind } from './types';

export type Tab = 'home' | 'inbox' | 'you';

export type Screen =
  | {
      name: 'detail';
      postId: number;
      /** When it opened: newer comments pop in. */ openedAt: number;
    }
  | { name: 'search'; q: string }
  | { name: 'create'; comm: CommunityId };

export interface Sheet {
  kind: SheetKind;
  postId: number;
}

export interface Nav {
  tab: Tab;
  feedTab: FeedTab;
  /** A community page, shown on the Home tab instead of the feed. */
  comm: CommunityId | null;
  /** Screens over the tab: one screen, or a post opened from search ([search, detail]). */
  stack: Screen[];
  drawer: boolean;
  sheet: Sheet | null;
}

export const INITIAL_NAV: Nav = {
  tab: 'home',
  feedTab: 'foryou',
  comm: null,
  stack: [],
  drawer: false,
  sheet: null,
};

export type NavAction =
  | { type: 'tab'; tab: Tab }
  | { type: 'feedTab'; feedTab: FeedTab }
  | { type: 'openComm'; comm: CommunityId }
  | { type: 'openPost'; postId: number; at: number }
  | { type: 'openSearch' }
  | { type: 'query'; q: string }
  | { type: 'openCreate'; comm: CommunityId }
  | { type: 'posted' }
  | { type: 'hidden'; postId: number }
  | { type: 'drawer'; open: boolean }
  | { type: 'sheet'; sheet: Sheet | null }
  | { type: 'back' };

export function topScreen(nav: Nav): Screen | undefined {
  return nav.stack.at(-1);
}

/** Opening a screen closes the drawer and sheet. */
function show(nav: Nav, stack: Screen[]): Nav {
  return { ...nav, stack, drawer: false, sheet: null };
}

/**
 * What Back does, or null when Hubbub has nothing left to close (the phone
 * goes home): sheet, drawer, top screen, community page, other tab, Following.
 */
export function backStep(nav: Nav): Nav | null {
  if (nav.sheet) return { ...nav, sheet: null };
  if (nav.drawer) return { ...nav, drawer: false };
  if (nav.stack.length) return { ...nav, stack: nav.stack.slice(0, -1) };
  if (nav.comm) return { ...nav, comm: null };
  if (nav.tab !== 'home') return { ...nav, tab: 'home' };
  if (nav.feedTab !== 'foryou') return { ...nav, feedTab: 'foryou' };
  return null;
}

export function navReducer(nav: Nav, a: NavAction): Nav {
  switch (a.type) {
    case 'tab':
      return { ...show(nav, []), tab: a.tab, comm: null };
    case 'feedTab':
      return { ...nav, feedTab: a.feedTab };
    case 'openComm':
      return { ...show(nav, []), tab: 'home', comm: a.comm };
    case 'openPost': {
      const detail: Screen = { name: 'detail', postId: a.postId, openedAt: a.at };
      const top = topScreen(nav);
      // A post opened from search comes back to the results.
      return show(nav, top?.name === 'search' ? [top, detail] : [detail]);
    }
    case 'openSearch':
      return show(nav, [{ name: 'search', q: '' }]);
    case 'query': {
      const top = topScreen(nav);
      if (top?.name !== 'search' || top.q === a.q) return nav;
      return { ...nav, stack: [...nav.stack.slice(0, -1), { ...top, q: a.q }] };
    }
    case 'openCreate':
      return show(nav, [{ name: 'create', comm: a.comm }]);
    case 'posted':
      return { ...show(nav, []), tab: 'home', feedTab: 'foryou', comm: null };
    case 'hidden': {
      const top = topScreen(nav);
      const leave = top?.name === 'detail' && top.postId === a.postId;
      return { ...nav, sheet: null, stack: leave ? nav.stack.slice(0, -1) : nav.stack };
    }
    case 'drawer':
      return nav.drawer === a.open ? nav : { ...nav, drawer: a.open };
    case 'sheet':
      return { ...nav, sheet: a.sheet };
    case 'back':
      return backStep(nav) ?? nav;
  }
}

/** Light status-bar icons over the coloured community and post headers. */
export function statusTone(nav: Nav): StatusTone {
  const top = topScreen(nav);
  if (top) return top.name === 'detail' ? 'light' : 'dark';
  return nav.tab === 'home' && nav.comm ? 'light' : 'dark';
}
