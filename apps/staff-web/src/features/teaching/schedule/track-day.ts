import type { Span } from '@ab/schedule';

// Time off against the hours a day shows, 08 to 24; instants in epoch ms.

interface Bounds {
  /** Midnight of the day, and of the next. */
  from: number;
  to: number;
}

const TRACK_START = 8 * 60 * 60_000;

/** The span leaves nothing of the shown day. */
export const coversDay = (span: Span, { from, to }: Bounds): boolean =>
  Date.parse(span.starts_at) <= from + TRACK_START && Date.parse(span.ends_at) >= to;

/** The span takes some of the shown day. Days of another zone end shortly after midnight here. */
export const touchesDay = (span: Span, { from, to }: Bounds): boolean =>
  Date.parse(span.starts_at) < to && Date.parse(span.ends_at) > from + TRACK_START;
