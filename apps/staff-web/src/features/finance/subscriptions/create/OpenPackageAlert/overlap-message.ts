import type { RenewalOverlap } from '@ab/shared';
import { t } from '@ab/web-kit';
import { dateLabel } from '@/features/teaching/schedule';

type Overlap = Pick<RenewalOverlap, 'from' | 'status' | 'until'>;

/** An unpaid package may be a mistake, so it gets the wording that offers cancelling it. */
const unpaidWithEnd = (o: Overlap): o is Overlap & { until: string } =>
  o.status === 'unpaid' && o.until !== undefined;

const untilText = (template: string, until: string, from: string): string =>
  template.replace('{until}', dateLabel(until)).replace('{from}', dateLabel(from));

/** What the 400 renewal_overlaps_current says: the package in the way and the first free day. */
export function overlapMessage(o: Overlap): string {
  if (unpaidWithEnd(o)) return untilText(t.openPackage.overlapUnpaid, o.until, o.from);
  if (o.until !== undefined) return untilText(t.openPackage.overlap, o.until, o.from);
  return t.openPackage.overlapFrom.replace('{from}', dateLabel(o.from));
}
