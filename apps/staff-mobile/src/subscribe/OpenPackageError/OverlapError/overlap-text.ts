import type { RenewalOverlap } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { dayLabel } from '@/calendar';

const o = t.openPackage;

/** The overlap in words: an unpaid package in the way says so, a running one says until when. */
export function overlapText({ from, status, until }: RenewalOverlap): string {
  const first = dayLabel(from);
  if (until === undefined) return o.overlapFrom.replace('{from}', first);
  const template = status === 'unpaid' ? o.overlapUnpaid : o.overlap;
  return template.replace('{until}', dayLabel(until)).replace('{from}', first);
}

export const startFromLabel = (from: string): string =>
  o.startFrom.replace('{from}', dayLabel(from));
