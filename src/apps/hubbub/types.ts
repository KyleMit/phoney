import type { CommunityId } from './data/communities';

/** My vote on a post or comment: up, none, down. */
export type Vote = -1 | 0 | 1;
export type VoteDir = 1 | -1;

export interface Community {
  /** Shown as `h/<name>`. */
  name: string;
  icon: string;
  /** Icon circle colour. */
  bg: string;
  /** Header colour on the community page and on its posts. */
  color: string;
  members: string;
  online: string;
}

/** A feed post: a seed post, an ad, or one of mine (`mine`, `at`, `body`). */
export interface Post {
  id: number;
  /** Community; absent for ads. */
  c?: CommunityId;
  user: string;
  /** Age label of a seed post ('1h'); my posts have `at` instead. */
  time?: string;
  /** When I posted it (ms). */
  at?: number;
  title: string;
  /** My post's body text (the prototype doesn't show it anywhere yet). */
  body?: string;
  /** The "photo": a gradient with a big emoji and a small one. */
  bg: string;
  e: string;
  e2: string;
  votes: number;
  ad?: boolean;
  /** An ad's site label. */
  site?: string;
  mine?: boolean;
}

/** A comment. `parent` is the comment it replies to (null at the top level). */
export interface Comment {
  id: number;
  parent: number | null;
  user: string;
  text: string;
  votes: number;
  /** Index into AVATARS. */
  av: number;
  /** Age label of a seed comment ('16m'); posted comments have `at` instead. */
  time?: string;
  at?: number;
}

/** A comment written this session or earlier: mine, or a pretend reply to mine (persisted). */
export interface PostedComment extends Comment {
  postId: number;
  at: number;
  mine: boolean;
}

/** What other apps (or notifications) can open Hubbub with. */
export interface HubbubIntent {
  /** A post id: opens that post. */
  post?: number;
}

export type SheetKind = 'more' | 'share';
