/** Auto-replies: who answers, when, and with what. Pure (randomness via Math.random). */
import { pick, randInt } from '@/lib/random';
import { rollDie } from './effects';
import { PEOPLE, type ChatId, type PersonId } from './data/people';
import {
  ANIMAL_MIX,
  ANIMAL_REPLIES,
  AUTO_REACTS,
  EMOJI_REPLIES,
  REPLIES,
  REPLY_GIFS,
  REPLY_STICKERS,
} from './data/replies';
import {
  diceMsg,
  emojiOnly,
  gifMsg,
  stickerMsg,
  textMsg,
  voiceMsg,
  waveMsg,
  type NewChatMsg,
  type Sent,
} from './model';

export interface ReplyPlan {
  /** Group member who answers (null in a one-to-one chat). */
  who: PersonId | null;
  /** Ms until they react to my message, or null for no reaction. */
  reactAfter: number | null;
  /** Ms until the typing dots show. */
  typingAfter: number;
  /** Ms of typing before the reply lands. */
  replyAfter: number;
}

export const REACT_CHANCE = 0.4;
export const REACT_AFTER_MS = 650;

export function planReply(chat: ChatId): ReplyPlan {
  const group = PEOPLE[chat].group;
  return {
    who: group ? pick(group) : null,
    reactAfter: Math.random() < REACT_CHANCE ? REACT_AFTER_MS : null,
    typingAfter: 700 + Math.random() * 700,
    replyAfter: 1300 + Math.random() * 1300,
  };
}

/**
 * Their answer to what I sent: an emoji echo for emoji-only messages, else
 * sometimes a sticker (14%), voice note (12%) or GIF (8%), otherwise a text
 * (toy friends answer in character).
 */
export function makeReply(chat: ChatId, who: PersonId | null, sent: Sent | null): NewChatMsg {
  if (sent?.type === 'wave') return waveMsg('them', who);
  const r = Math.random();
  if (sent?.type === 'dice' && r < 0.6) return diceMsg('them', rollDie(), who);
  if (sent && emojiOnly(sent.text) && r < 0.55) {
    return textMsg('them', pick([...EMOJI_REPLIES, sent.text! + sent.text!]), who);
  }
  if (r < 0.14) return stickerMsg('them', pick(REPLY_STICKERS), who);
  if (r < 0.26) return voiceMsg('them', randInt(3, 7), who);
  if (r < 0.34) return gifMsg('them', pick(REPLY_GIFS), who);
  const own = ANIMAL_REPLIES[who ?? chat];
  return textMsg('them', pick(own ? [...own, ...REPLIES.slice(0, ANIMAL_MIX)] : REPLIES), who);
}

export const pickAutoReact = (): string => pick(AUTO_REACTS);

/** Notification title: "Playgroup · Bunny". */
export function replyTitle(chat: ChatId, who: PersonId | null): string {
  return PEOPLE[chat].name + (who ? ' · ' + PEOPLE[who].name : '');
}
