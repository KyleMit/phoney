import type { CallLogEntry } from '@/shell/phone/types';
import { PEOPLE, isChatId, type ChatId } from './data/people';
import { lastChatMsg, type ChatMsg, type Thread } from './model';

export interface ChatterCall {
  key: string;
  chat: ChatId;
  /** The card is posted when the pretend call ends. */
  at: number;
  video: boolean;
  outgoing: boolean;
  durationSeconds: number | null;
}

export const NO_CALLS: readonly ChatterCall[] = [];

export function completedChatterCalls(log: readonly CallLogEntry[]): ChatterCall[] {
  const calls: ChatterCall[] = [];
  for (const item of log) {
    if (!item.completed || !isChatId(item.id)) continue;
    calls.push({
      key: `call-${item.id}-${item.at}-${item.completed.at}`,
      chat: item.id,
      at: item.completed.at,
      video: item.completed.video ?? item.video,
      outgoing: item.dir === 'out',
      durationSeconds: item.completed.durationSeconds,
    });
  }
  return calls.sort((a, b) => a.at - b.at);
}

export function latestChatterCalls(calls: readonly ChatterCall[]) {
  const latest: Partial<Record<ChatId, ChatterCall>> = {};
  for (const call of calls) latest[call.chat] = call;
  return latest;
}

export function latestActivityAt(thread: Thread, call?: ChatterCall): number {
  return Math.max(thread.ts, call?.at ?? 0);
}

export function latestActivityIsCall(thread: Thread, call: ChatterCall): boolean {
  return call.at >= (lastChatMsg(thread)?.at ?? 0);
}

export const callPreview = (call: ChatterCall) =>
  call.outgoing ? `You called ${PEOPLE[call.chat].name}` : `${PEOPLE[call.chat].name} called you`;

/** Place completed calls before the first message that was sent later. */
export function interleaveCalls(messages: readonly ChatMsg[], calls: readonly ChatterCall[]) {
  const before = new Map<number, ChatterCall[]>();
  let i = 0;
  for (const message of messages) {
    const position = i;
    while (i < calls.length && calls[i]!.at < message.at) i++;
    if (i !== position) before.set(message.id, calls.slice(position, i));
  }
  return { before, after: calls.slice(i) };
}
