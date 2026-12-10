import type { ChatId } from './data/people';

export type Waved = Partial<Record<ChatId, string>>;

export function waveDay(date: Date): string {
  // Use the phone's local calendar, including at a UTC date boundary.
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}
