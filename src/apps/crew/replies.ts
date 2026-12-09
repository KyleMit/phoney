/** Who answers a message, with what, and how the notification reads (no React). */
import { pick } from '@/lib/random';
import { MEMBERS, REPLIERS } from './data/members';
import { AUTO_REACTS, REPLIES } from './data/replies';
import { channelTitle } from './model';
import type { Channel, MemberId } from './types';

/** Someone reacts to your message after this long... */
export const REACT_MS = 1400;
/** ...and someone replies after this long. */
export const REPLY_MS = 3200;

export interface ReplyPlan {
  who: MemberId;
  text: string;
  /** The reaction your message gets first. */
  react: string;
}

/** A DM is answered by its member; a channel by any of the crew. */
export function planReply(ch: Channel): ReplyPlan {
  return { who: ch.dm ?? pick(REPLIERS), text: pick(REPLIES), react: pick(AUTO_REACTS) };
}

/** The heads-up for a reply that lands while you're elsewhere. */
export function replyNotice(ch: Channel, who: MemberId, text: string) {
  const name = MEMBERS[who].name;
  return { title: ch.dm ? name : channelTitle(ch), text: `${name}: ${text}` };
}
