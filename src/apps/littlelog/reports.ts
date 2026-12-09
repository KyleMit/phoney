/** Reports chart (no React). */
import { BAR_STAGGER, REPORTS, WEEKDAYS } from './data/reports';
import type { Report, ReportId } from './types';

export interface Bar {
  /** Height, % of the chart. */
  h: number;
  color: string;
  /** Weekday letter under the bar. */
  label: string;
  /** Grow-in delay in seconds ("0.15"). */
  delay: string;
}

export function reportFor(id: ReportId): Report {
  return REPORTS.find((r) => r.id === id) ?? REPORTS[0]!;
}

/** One bar per weekday, growing in one after another. */
export function reportBars(r: Report): Bar[] {
  return r.bars.map((h, i) => ({
    h: Math.max(0, Math.min(100, h)),
    color: r.color,
    label: WEEKDAYS[i] ?? '',
    delay: (i * BAR_STAGGER).toFixed(2),
  }));
}
