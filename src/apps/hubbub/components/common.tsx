import { memo } from 'react';
import { useNow } from '@/lib/useNow';
import { fmtAgo } from '../format';

/** "now", "5m", "2h": how long ago `at` was, refreshed once a minute. */
export const Ago = memo(function Ago({ at }: { at: number }) {
  const now = useNow().getTime();
  return <>{fmtAgo(now - at)}</>;
});

/** A seed item's fixed age label, or the live age of one of mine. */
export function Age({ time, at }: { time?: string; at?: number }) {
  if (at !== undefined) return <Ago at={at} />;
  return <>{time ?? 'now'}</>;
}
