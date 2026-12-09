import { createContext, useContext } from 'react';
import type { CommunityId } from './data/communities';
import type { InboxItem } from './data/inbox';
import type { FeedTab, PostDraft } from './feed';
import type { Tab } from './nav';
import type { SheetKind, VoteDir } from './types';

/**
 * Everything a Hubbub screen can do. The object is stable for the life of the
 * app, so memoized cards and rows never re-render because of it.
 */
export interface HubbubActions {
  /** Nav Back: returns false when there is nothing left to close. */
  back(): boolean;
  /** A header ← / ✕ button. */
  goBack(): void;
  setTab(tab: Tab): void;
  setFeedTab(tab: FeedTab): void;
  openDrawer(): void;
  closeDrawer(): void;
  openSearch(): void;
  setQuery(q: string): void;
  openPost(id: number): void;
  /** A post's community; posts without one (ads) just say "Sponsored post". */
  openComm(comm: CommunityId | undefined): void;
  toggleJoin(comm: CommunityId): void;
  openCreate(): void;
  submitPost(draft: PostDraft): void;
  vote(postId: number, dir: VoteDir): void;
  award(postId: number): void;
  openSheet(kind: SheetKind, postId: number): void;
  closeSheet(): void;
  shareWith(name: string): void;
  copyLink(): void;
  save(postId: number, on: boolean): void;
  hide(postId: number): void;
  report(): void;
  shop(): void;
  sort(): void;
  editProfile(): void;
  openInbox(item: InboxItem): void;
  cvote(commentId: number, dir: VoteDir): void;
  caward(commentId: number): void;
  saveComment(): void;
  /** Posts my comment (a reply when `parent` is set); someone replies a little later. */
  postComment(postId: number, text: string, parent: number | null): void;
}

export const ActionsContext = createContext<HubbubActions | null>(null);

export function useActions(): HubbubActions {
  const actions = useContext(ActionsContext);
  if (!actions) throw new Error('useActions() must be used inside Hubbub');
  return actions;
}
