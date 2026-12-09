/** "3:07" — 12-hour clock without AM/PM, as on the prototype's status bar. */
export function fmtClock(d: Date): string {
  return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** "Tue, December 9" */
export function fmtLongDate(d: Date): string {
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric' });
}

/** "1:05" from seconds. */
export function fmtDuration(totalSecs: number): string {
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
