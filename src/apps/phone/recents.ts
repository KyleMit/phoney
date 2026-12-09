/** Recents logic (no React): the shell's call log merged over the pretend history. */
import type { CallLogEntry, CallRequest } from '@/shell/phone/types';
import { UNKNOWN_BG } from './data/contacts';
import { callRequest, faceOf } from './contacts';
import type { CallDir, Contact, Face, SeedCall } from './types';

/** "Just now" · "5 min ago" · "2 hr ago" */
export function ago(at: number, now: number): string {
  const s = Math.max(0, Math.floor((now - at) / 1000));
  if (s < 60) return 'Just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  return `${Math.floor(m / 60)} hr ago`;
}

export interface RecentRow {
  key: string;
  /** Set when the call was with a saved contact (tapping opens their details). */
  contactId?: string;
  name: string;
  face: Face;
  dir: CallDir;
  video: boolean;
  /** "Mobile · Yesterday", "Video · 3 min ago" */
  sub: string;
  /** Calls back the same way (voice or video). */
  redial: CallRequest;
}

interface Entry {
  key: string;
  id?: string;
  dir: CallDir;
  time: string;
  video: boolean;
  /** How the shell logged a caller that isn't a contact. */
  name?: string;
  bg?: string;
  label?: string;
  emoji?: boolean;
}

/**
 * Recents, newest first: the shell's call log (this session's calls) on top
 * of the pretend history. Calls with a saved contact show that contact.
 */
export function buildRecents(
  log: readonly CallLogEntry[],
  seed: readonly SeedCall[],
  contacts: readonly Contact[],
  now: number,
): RecentRow[] {
  const byId = new Map(contacts.map((c) => [c.id, c]));
  const used = new Map<number, number>();
  const entries: Entry[] = [
    ...log.map((l) => {
      // Keyed by time so rows keep their keys as new calls are added on top.
      const n = used.get(l.at) ?? 0;
      used.set(l.at, n + 1);
      return {
        key: n ? `log-${l.at}-${n}` : `log-${l.at}`,
        id: l.id,
        dir: l.dir,
        time: ago(l.at, now),
        video: l.video,
        name: l.name,
        bg: l.bg,
        label: l.label,
        emoji: l.emoji,
      };
    }),
    ...seed.map((s, i) => ({ ...s, key: `seed-${i}`, video: !!s.video })),
  ];
  return entries.map((e) => {
    const base = {
      key: e.key,
      dir: e.dir,
      video: e.video,
      sub: `${e.video ? 'Video' : 'Mobile'} · ${e.time}`,
    };
    const c = e.id ? byId.get(e.id) : undefined;
    if (c) {
      return {
        ...base,
        contactId: c.id,
        name: c.name,
        face: faceOf(c),
        redial: callRequest(c, e.video),
      };
    }
    const name = e.name || 'Unknown';
    const face: Face = { bg: e.bg || UNKNOWN_BG, label: e.label || '#', emoji: !!e.emoji };
    return {
      ...base,
      name,
      face,
      redial: {
        ...(e.id ? { id: e.id } : {}),
        name,
        bg: face.bg,
        ...(face.emoji ? { emoji: face.label } : { initial: face.label }),
        video: e.video,
      },
    };
  });
}
