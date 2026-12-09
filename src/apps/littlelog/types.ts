import type { IconName } from '@/shell/iconNames';
import type { KidId } from './data/kids';

export type { KidId };

export interface Kid {
  id: string;
  name: string;
  /** Avatar emoji, on `bg`. */
  e: string;
  bg: string;
  age: string;
  /** Weight and height, as shown on the Child tab. */
  w: string;
  h: string;
}

/* ---------- log entries ---------- */

export const LOG_KINDS = ['sleep', 'nursing', 'bottle', 'diaper', 'bath'] as const;
/** Things that are logged with a time (feeds, diapers, sleeps, baths). */
export type LogKind = (typeof LOG_KINDS)[number];
/** The full-screen "Add ..." pages a home tile opens. */
export type LogScreen = LogKind | 'milestones';

export interface LogEntry {
  kind: LogKind;
  /** When it was saved (epoch ms). */
  at: number;
  /** Shown on the home tile: "1h 15m", "(L) 5m, (R) 5m", "4oz", "Poo". */
  detail: string;
}

/** Each child's saved entries, newest first. */
export type LogBook = Record<KidId, LogEntry[]>;

/** Milestone ids each child has reached. */
export type MilestoneBook = Record<KidId, string[]>;

/** Reminder bells on the home tiles, by tile. */
export type Alarms = Partial<Record<LogScreen, boolean>>;

export interface Settings {
  sounds: boolean;
  reminders: boolean;
  metric: boolean;
}
export type SettingKey = keyof Settings;

/* ---------- timers (wall-clock start times, never tick counts) ---------- */

export type Side = 'L' | 'R';

/** A nursing session: milliseconds banked per side, plus the side running now. */
export interface Nursing {
  L: number;
  R: number;
  run: { side: Side; since: number } | null;
}

export interface Timers {
  /** Running sleep timer start (epoch ms), per child. Keeps running off-screen. */
  sleep: Partial<Record<KidId, number>>;
  /** The nursing screen's session (cleared when that screen closes). */
  nursing: Nursing | null;
  /** The bath screen's start time (cleared when that screen closes). */
  bath: number | null;
}

/** A time of day on the manual sleep picker (minutes in steps of 5). */
export interface TimeOfDay {
  h: number;
  m: number;
}

export interface ManualTimes {
  start: TimeOfDay | null;
  end: TimeOfDay | null;
}
export type TimeEnd = keyof ManualTimes;

/* ---------- screens ---------- */

export type Tab = 'home' | 'reports' | 'plans' | 'insights' | 'child';

export type SimpleSheet = 'kids' | 'inbox' | 'settings' | 'nap' | 'faq';
export type SheetState =
  { kind: SimpleSheet } | { kind: 'picker'; which: TimeEnd; init: TimeOfDay };

/* ---------- content shapes (data/*.ts) ---------- */

/** A home tile's text: "when  •  detail" on one line, or when and detail on two. */
export type TileLines = 'inline' | 'stacked';

export interface TileDef {
  kind: LogScreen;
  title: string;
  bg: string;
  icon: IconName;
  /** Icon colour. */
  ic: string;
  /** Tile height, icon left/top/size, text left and title size (px). */
  h: number;
  ix: number;
  iy: number;
  is: number;
  tx: number;
  fs: number;
  lines: TileLines;
  alarm?: boolean;
  /** The "LAST" badge. */
  last?: boolean;
}

export type DiaperType = 'Pee' | 'Poo' | 'Both';

export interface DiaperOption {
  type: DiaperType;
  e: string;
  /** The emoji that bursts out when picked. */
  burst: string;
}

export interface Milestone {
  id: string;
  e: string;
  label: string;
}

export interface SheetRowData {
  e?: string;
  label: string;
  sub?: string;
}

export type ReportId = 'sleep' | 'feed' | 'diaper';

export interface Report {
  id: ReportId;
  label: string;
  title: string;
  value: string;
  color: string;
  /** Bar heights (% of the chart), Monday first. */
  bars: readonly number[];
}
