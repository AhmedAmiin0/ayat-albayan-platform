import { SESSION_WINDOW_MS } from '@ab/shared';
import type { WindowLeft } from './ReplyWindowHint.types';

const MINUTE_MS = 60_000;

/**
 * What is left of the 24 h reply window after their last message, on the server's clock (R16):
 * null once it closed (then only an approved template goes). A part minute counts as a whole one.
 */
export function replyWindowLeft(lastInboundAt: string | null, now: Date): WindowLeft | null {
  const closesAt = Date.parse(lastInboundAt ?? '') + SESSION_WINDOW_MS;
  const left = Math.ceil((closesAt - now.getTime()) / MINUTE_MS);
  if (!(left > 0)) return null;
  return { hours: Math.floor(left / 60), minutes: left % 60 };
}

export const windowLeftText = (left: WindowLeft, words: string): string =>
  words.replace('{hours}', String(left.hours)).replace('{minutes}', String(left.minutes));
