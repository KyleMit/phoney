import { describe, expect, it } from 'vitest';
import {
  avatar,
  bigMsg,
  chatStatus,
  dateLine,
  diceMsg,
  emojiOnly,
  fmtTime,
  isBig,
  photoMsg,
  preview,
  rowPreview,
  sameSender,
  stickerMsg,
  textMsg,
  voiceMsg,
  gifMsg,
  type ChatMsg,
  type Message,
  type NewChatMsg,
  type NewMessage,
  type Thread,
} from './model';
import { SCENES } from './data/media';

const thread = (msgs: Message[]): Thread => ({
  theme: 'classic',
  quick: '👍',
  time: 'Tue',
  ts: 1,
  unread: false,
  pinned: false,
  archived: false,
  vanish: false,
  deliveredId: 0,
  seenId: 0,
  msgs,
});
const withId = (m: NewMessage, id: number): Message =>
  m.type === 'date' ? { ...m, id } : { ...m, id, at: 0 };
const chatMsg = (m: NewChatMsg): ChatMsg => ({ ...m, id: 1, at: 0 });

describe('emojiOnly', () => {
  it.each(['👍', '😍😍😍', '❤️', '👨‍👩‍👧', '👋🏽 👋', '🇺🇸'])('%s is emoji only', (s) => {
    expect(emojiOnly(s)).toBe(true);
  });

  it.each(['', '   ', 'hi 😀', 'Yay!! 🎉', '1️⃣', '#', '😀😀😀😀😀😀😀😀😀'])('%j is not', (s) => {
    expect(emojiOnly(s)).toBe(false);
  });

  it('handles undefined', () => {
    expect(emojiOnly(undefined)).toBe(false);
  });
});

describe('isBig', () => {
  it('shows emoji-only texts and quick reactions big', () => {
    expect(isBig(chatMsg(textMsg('me', '🐶')))).toBe(true);
    expect(isBig(chatMsg(bigMsg('me', '💜')))).toBe(true);
    expect(isBig(chatMsg(textMsg('me', 'Bubbles!!')))).toBe(false);
    expect(isBig(chatMsg(stickerMsg('me', '🐶')))).toBe(false);
  });
});

describe('preview', () => {
  it('describes each kind of message, prefixing mine with "You:"', () => {
    expect(preview(textMsg('them', 'Hi!'))).toBe('Hi!');
    expect(preview(textMsg('me', 'Hi!'))).toBe('You: Hi!');
    expect(preview(photoMsg('them', SCENES[0]!))).toBe('📷 Photo');
    expect(preview(voiceMsg('me', 3))).toBe('You: 🎤 Voice message');
    expect(preview(stickerMsg('them', '🦄'))).toBe('Sent a sticker 🦄');
    expect(preview(gifMsg('them', { emoji: '🎉', anim: 'none', bg: '#fff' }))).toBe('Sent a GIF');
    expect(preview(diceMsg('me', 4))).toBe('You: 🎲 Rolled a 4');
    expect(preview(undefined)).toBe('');
  });
});

describe('rowPreview', () => {
  it('uses the last message, skipping date lines', () => {
    const t = thread([withId(textMsg('them', 'one'), 1), withId(dateLine('TODAY'), 2)]);
    expect(rowPreview(t)).toBe('one');
  });

  it('names the group member who wrote it', () => {
    const t = thread([withId(textMsg('them', 'Me me me!!', 'puppy'), 1)]);
    expect(rowPreview(t)).toBe('Puppy: Me me me!!');
  });

  it('is empty for an empty thread', () => {
    expect(rowPreview(thread([]))).toBe('');
  });
});

describe('sameSender', () => {
  const a = withId(textMsg('them', 'a', 'bunny'), 1);
  const b = withId(textMsg('them', 'b', 'bunny'), 2);
  const c = withId(textMsg('them', 'c', 'kitty'), 3);
  const d = withId(dateLine('X'), 4);

  it('groups consecutive messages from the same person', () => {
    expect(sameSender(a, b)).toBe(true);
    expect(sameSender(b, c)).toBe(false);
    expect(sameSender(c, d)).toBe(false);
    expect(sameSender(undefined, a)).toBe(false);
  });
});

describe('avatar / chatStatus / fmtTime', () => {
  it('sizes emoji larger than initials', () => {
    expect(avatar('bear', 58)).toEqual({ bg: '#ffe2b8', label: '🐻', fs: 32 });
    expect(avatar('mom', 58)).toEqual({ bg: '#ff7aa2', label: 'M', fs: 24 });
  });

  it('describes who is around', () => {
    expect(chatStatus('mom')).toBe('Active now');
    expect(chatStatus('grandma')).toBe('Active 1h ago');
    expect(chatStatus('grandpa')).toBe('Active 2h ago');
    expect(chatStatus('family')).toBe('Auntie is active');
    expect(chatStatus('playgroup')).toBe('Bunny is active');
    expect(chatStatus('family', false)).toBe('6 members');
  });

  it('formats a 12-hour time', () => {
    expect(fmtTime(new Date(2026, 0, 1, 8, 2))).toBe('8:02 AM');
    expect(fmtTime(new Date(2026, 0, 1, 12, 30))).toBe('12:30 PM');
    expect(fmtTime(new Date(2026, 0, 1, 0, 5))).toBe('12:05 AM');
  });
});
