import { clockMinutes, isDivider } from './model';
import type { Entry } from './types';

/** Within a day, adjacent messages from the same sender share a header. */
export function continuesGroup(previous: Entry | undefined, current: Entry | undefined): boolean {
  if (!previous || !current || isDivider(previous) || isDivider(current)) return false;
  if (previous.who !== current.who) return false;

  const minutes =
    previous.at !== undefined && current.at !== undefined
      ? (current.at - previous.at) / 60_000
      : clockMinutes(current.time) - clockMinutes(previous.time);
  return minutes >= 0 && minutes <= 5;
}
