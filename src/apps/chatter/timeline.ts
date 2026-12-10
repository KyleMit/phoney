import { PEOPLE, type ChatId, type PersonId } from './data/people';
import { emojiOnly, fmtTime, preview, type ChatMsg, type Thread } from './model';

const TIME_GAP = 20 * 60_000;
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const yearLabel = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export const startsTimeBlock = (message: ChatMsg, previous: ChatMsg | undefined) =>
  !previous || message.at - previous.at >= TIME_GAP;

export function timelineTime(at: number, now: number): string {
  const date = new Date(at);
  const today = new Date(now);
  if (date.toDateString() === today.toDateString()) return fmtTime(date);
  const weekAgo = new Date(today);
  weekAgo.setDate(today.getDate() - 6);
  weekAgo.setHours(0, 0, 0, 0);
  const day =
    date >= weekAgo && date < today
      ? weekday.format(date)
      : (date.getFullYear() === today.getFullYear() ? dateLabel : yearLabel).format(date);
  return `${day} at ${fmtTime(date)}`;
}

export const messageAuthor = (message: ChatMsg, chat: ChatId) =>
  message.from === 'me' ? PEOPLE.me.name : PEOPLE[message.who ?? chat].name;

export function quotedText(message: ChatMsg): string {
  if (message.type === 'text' && message.wave) return '👋 Wave';
  return preview({ ...message, from: 'them' });
}

export type Receipt = 'sending' | 'delivered' | 'seen';

export function receiptFor(thread: Thread, id: number): Receipt {
  if (thread.seenId >= id) return 'seen';
  return thread.deliveredId >= id ? 'delivered' : 'sending';
}

export function readersFor(thread: Thread, chat: ChatId, id: number): readonly PersonId[] {
  const members = PEOPLE[chat].group;
  if (!members) return [chat];
  return members.filter((member) => (thread.seenBy?.[member] ?? 0) >= id);
}

export function firstEmoji(value: string): string | undefined {
  if (typeof Intl.Segmenter !== 'function') return Array.from(value).find(emojiOnly);
  const segments = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value);
  for (const { segment } of segments) {
    if (emojiOnly(segment)) return segment;
  }
  return undefined;
}

export function localScale(element: HTMLElement): number {
  return element.offsetWidth > 0
    ? element.getBoundingClientRect().width / element.offsetWidth || 1
    : 1;
}
