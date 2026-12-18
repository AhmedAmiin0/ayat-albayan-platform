import { SESSION_WINDOW_MS } from '@ab/shared';
import type { WindowLeft } from './window-left.types';

const MINUTE = 60_000;

/**
 * The reply window left at `now` (the server's clock, docs/57 R16), minutes rounded down so it
 * never promises time that is gone; null once it closed (a template only) or with no inbound
 * message. A message stamped ahead of the clock leaves 24 h, never more.
 */
export function windowLeft(lastInboundAt: string | null | undefined, now: Date): WindowLeft | null {
  const at = Date.parse(lastInboundAt ?? '');
  const left = Math.min(SESSION_WINDOW_MS, at + SESSION_WINDOW_MS - now.getTime());
  if (!(left > 0)) return null;
  const minutes = Math.floor(left / MINUTE);
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}
