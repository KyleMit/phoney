/** The log book (no React): saving entries, home tile summaries, milestones. */
import { MILESTONES } from './data/logs';
import { SEED_LOG } from './data/home';
import { fmtHoursMins, spanMinutes } from './timing';
import type {
  KidId,
  LogBook,
  LogEntry,
  LogKind,
  LogScreen,
  ManualTimes,
  TileDef,
  Timers,
} from './types';

/** Entries kept per child (oldest dropped first). */
export const MAX_ENTRIES = 200;

/** Adds an entry to the top of `kid`'s log, keeping the newest MAX_ENTRIES. */
export function addEntry(book: LogBook, kid: KidId, entry: LogEntry): LogBook {
  return { ...book, [kid]: [entry, ...(book[kid] ?? [])].slice(0, MAX_ENTRIES) };
}

/** The newest entry of `kind` (entries are newest first). */
export function latest(entries: readonly LogEntry[], kind: LogKind): LogEntry | undefined {
  return entries.find((e) => e.kind === kind);
}

/** "Just now" · "5 min ago" · "1 hour ago" · "3 days ago" */
export function ago(at: number, now: number): string {
  const s = Math.max(0, Math.floor((now - at) / 1000));
  if (s < 60) return 'Just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? '1 hour ago' : `${h} hours ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? '1 day ago' : `${d} days ago`;
}

/** [when, detail] of the last `kind` logged for a child, or the pretend history. */
export function lastLogged(
  entries: readonly LogEntry[],
  kind: LogKind,
  now: number,
): readonly [string, string] {
  const e = latest(entries, kind);
  return e ? [ago(e.at, now), e.detail] : SEED_LOG[kind];
}

/** A home tile's two text lines (the second may be empty). */
export function tileLines(
  tile: TileDef,
  entries: readonly LogEntry[],
  msDone: number,
  now: number,
): readonly [string, string] {
  if (tile.kind === 'milestones') {
    return [`${msDone} of ${MILESTONES.length} done ⭐`, ''];
  }
  const [when, detail] = lastLogged(entries, tile.kind, now);
  return tile.lines === 'stacked' ? [when, detail] : [`${when}  •  ${detail}`, ''];
}

/* ---------- what the log screens save (timers: see timing.ts) ---------- */

/** The manual sleep's detail ("1h 30m"), or null until both times are picked. */
export function manualSleepDetail(m: ManualTimes): string | null {
  return m.start && m.end ? fmtHoursMins(spanMinutes(m.start, m.end)) : null;
}

export function bottleDetail(oz: number): string {
  return `${oz}oz`;
}

/** The log screen to reopen on launch: one whose timer was left running (or paused). */
export function resumeScreen(t: Timers): LogScreen | null {
  if (t.nursing) return 'nursing';
  if (t.bath !== null) return 'bath';
  return null;
}

/* ---------- milestones, checklists ---------- */

/** How many known milestones are in `done` (unknown ids are ignored). */
export function milestonesDone(done: readonly string[] | undefined): number {
  if (!done) return 0;
  return MILESTONES.filter((m) => done.includes(m.id)).length;
}

/** Adds `id` if it's missing, removes it if it's there. */
export function toggleId<T>(list: readonly T[], id: T): T[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}
