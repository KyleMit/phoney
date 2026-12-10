import type { ChatMsg, Message } from './model';

type WithoutTime<M> = M extends ChatMsg ? Omit<M, 'at'> : M;
type UndatedMessage = WithoutTime<Message>;

const MINUTE = 60_000;
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const LABEL = /^(?:(SUN|MON|TUE|WED|THU|FRI|SAT) AT )?(\d{1,2}):(\d{2}) (AM|PM)$/i;

function timeFromLabel(label: string, before: number): number {
  const match = LABEL.exec(label);
  if (!match) return before;
  const [, day, hourText, minuteText, half] = match;
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (hour < 1 || hour > 12 || minute > 59) return before;

  const at = new Date(before);
  at.setHours((hour % 12) + (half?.toUpperCase() === 'PM' ? 12 : 0), minute, 0, 0);
  if (day) {
    at.setDate(at.getDate() - ((at.getDay() - DAYS.indexOf(day.toUpperCase()) + 7) % 7));
  }
  if (at.getTime() > before) at.setDate(at.getDate() - (day ? 7 : 1));
  return at.getTime();
}

/** Estimate old timestamps from newest to oldest, placing each run under its date label. */
export function stampHistory(msgs: readonly UndatedMessage[], latestAt: number): Message[] {
  const stamped = new Array<Message>(msgs.length);
  let end = msgs.length;
  let ceiling = latestAt;
  for (let i = msgs.length - 1; i >= -1; i--) {
    const marker = msgs[i];
    if (marker && marker.type !== 'date') continue;

    const first = i + 1;
    const latestStart = ceiling - Math.max(0, end - first - 1) * MINUTE;
    const start = marker ? timeFromLabel(marker.text, latestStart) : latestStart;
    for (let j = first; j < end; j++) {
      const msg = msgs[j]!;
      if (msg.type !== 'date') stamped[j] = { ...msg, at: start + (j - first) * MINUTE };
    }
    if (marker) stamped[i] = marker;
    ceiling = start - MINUTE;
    end = i;
  }
  return stamped;
}

/** Preserve the known time of the latest user-era message in a v1 conversation. */
export function stampSavedHistory(
  msgs: readonly UndatedMessage[],
  seedEndId: number,
  latestAt: number,
): Message[] {
  const tail = msgs.findIndex((m) => m.id > seedEndId);
  if (tail < 0) return stampHistory(msgs, latestAt);

  return [
    ...stampHistory(msgs.slice(0, tail), latestAt - (msgs.length - tail) * MINUTE),
    ...stampHistory(msgs.slice(tail), latestAt),
  ];
}
