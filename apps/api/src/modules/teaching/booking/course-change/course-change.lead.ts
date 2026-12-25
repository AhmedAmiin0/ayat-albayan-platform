import { latestSet } from '@/modules/teaching/booking/core/course-read';
import type { ChangeRule } from './course-change.repo';

/**
 * The course's active rules, first the one whose teacher, zone and link the new days take. It leads
 * the latest set, as on the page: the rules a change of teacher ended stay active up to their last
 * day and until the nightly job closes them, and by age they would come first (R-OPEN-01).
 */
export function leadFirst(active: readonly ChangeRule[]): ChangeRule[] {
  const head = latestSet(active)?.head ?? active[0];
  return head ? [head, ...active.filter((rule) => rule !== head)] : [];
}
