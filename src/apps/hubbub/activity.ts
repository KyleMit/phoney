/**
 * What I did to posts, comments and communities (no React): votes, awards,
 * saved / hidden posts, joined communities and read inbox items. Persisted
 * as one object; the maps are sparse (a missing key means "no").
 */
import { DEFAULT_JOINED, type CommunityId } from './data/communities';
import type { Vote, VoteDir } from './types';

export type VoteMap = Record<string, VoteDir>;
export type FlagMap = Record<string, true>;
export type JoinMap = Partial<Record<CommunityId, boolean>>;

export interface Activity {
  /** Post votes, by post id. */
  votes: VoteMap;
  /** Comment votes, by comment id. */
  cvotes: VoteMap;
  awards: FlagMap;
  cawards: FlagMap;
  saved: FlagMap;
  hidden: FlagMap;
  joined: JoinMap;
  /** Inbox items I opened, by item id. */
  read: FlagMap;
}

export const DEFAULT_ACTIVITY: Activity = {
  votes: {},
  cvotes: {},
  awards: {},
  cawards: {},
  saved: {},
  hidden: {},
  joined: DEFAULT_JOINED,
  read: {},
};

export type ActivityAction =
  | { type: 'vote'; id: number; dir: VoteDir }
  | { type: 'cvote'; id: number; dir: VoteDir }
  | { type: 'award'; id: number }
  | { type: 'caward'; id: number }
  | { type: 'save'; id: number; on: boolean }
  | { type: 'hide'; id: number }
  | { type: 'join'; comm: CommunityId; on: boolean }
  | { type: 'read'; id: string };

/** Tapping the arrow I already picked clears my vote; the other arrow switches it. */
export function toggleVote(cur: Vote, dir: VoteDir): Vote {
  return cur === dir ? 0 : dir;
}

export function voteOf(map: VoteMap, id: number): Vote {
  return map[id] ?? 0;
}

function setVote(map: VoteMap, id: number, dir: VoteDir): VoteMap {
  const next = { ...map };
  const v = toggleVote(voteOf(map, id), dir);
  if (v === 0) delete next[id];
  else next[id] = v;
  return next;
}

function setFlag(map: FlagMap, id: number | string, on: boolean): FlagMap {
  if (!!map[id] === on) return map;
  const next = { ...map };
  if (on) next[id] = true;
  else delete next[id];
  return next;
}

export function activityReducer(a: Activity, action: ActivityAction): Activity {
  switch (action.type) {
    case 'vote':
      return { ...a, votes: setVote(a.votes, action.id, action.dir) };
    case 'cvote':
      return { ...a, cvotes: setVote(a.cvotes, action.id, action.dir) };
    case 'award':
      return a.awards[action.id] ? a : { ...a, awards: setFlag(a.awards, action.id, true) };
    case 'caward':
      return a.cawards[action.id] ? a : { ...a, cawards: setFlag(a.cawards, action.id, true) };
    case 'save':
      return { ...a, saved: setFlag(a.saved, action.id, action.on) };
    case 'hide':
      return { ...a, hidden: setFlag(a.hidden, action.id, true) };
    case 'join':
      return { ...a, joined: { ...a.joined, [action.comm]: action.on } };
    case 'read':
      return a.read[action.id] ? a : { ...a, read: setFlag(a.read, action.id, true) };
  }
}
