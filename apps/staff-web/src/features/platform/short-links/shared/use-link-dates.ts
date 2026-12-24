import { expiryParts, expiryText, type ExpiryParts } from '@ab/client-core';
import type { ShortLinkRow } from '@ab/shared';
import { clockOf, dateText } from '@ab/time';
import { useClock, dateAndClock, t, locale, useNow, useViewerTz } from '@ab/web-kit';
import { useLinkDays } from '@/features/platform/short-links/api/use-short-links';

// Dates in the viewer's zone and clock, plus the relative expiry line.

const DAY = { day: 'numeric', month: 'long' } as const;
const WEEKDAY = { weekday: 'long', day: 'numeric', month: 'long' } as const;
const FULL = { ...WEEKDAY, year: 'numeric' } as const;

type Expiry = Pick<ShortLinkRow, 'status' | 'expiresAt'>;

export interface LinkDates {
  now: Date;
  tz: string;
  /** Days an ended link stays before it is deleted. */
  purgeDays: number;
  /** Days a new link runs when none are picked. */
  defaultDays: number;
  day: (iso: string) => string;
  weekday: (iso: string) => string;
  /** The weekday, the date and the clock. */
  dayClock: (iso: string) => string;
  /** The weekday, the date with its year, and the clock. */
  full: (iso: string) => string;
  clock: (iso: string) => string;
  expiry: (row: Expiry) => { parts: ExpiryParts; text: string };
}

export function useLinkDates(): LinkDates {
  const tz = useViewerTz();
  const clock = { ...useClock(), tz };
  const now = useNow();
  const { defaultDays, purgeDays } = useLinkDays();
  const day = (iso: string) => dateText(new Date(iso), { tz, locale }, DAY);
  return {
    now,
    tz,
    purgeDays,
    defaultDays,
    day,
    weekday: (iso) => dateText(new Date(iso), { tz, locale }, WEEKDAY),
    dayClock: (iso) => dateAndClock(new Date(iso), clock, WEEKDAY),
    full: (iso) => dateAndClock(new Date(iso), clock, FULL),
    clock: (iso) => clockOf(new Date(iso), clock),
    expiry: (row) => {
      const parts = expiryParts(row, { now, tz, purgeDays });
      return { parts, text: expiryText(parts, { words: t.shortLinks.expiry, date: day }) };
    },
  };
}
