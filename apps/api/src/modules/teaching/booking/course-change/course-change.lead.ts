import { latestSet } from '@/modules/teaching/booking/core/course-read';
import type { ChangeRule } from './course-change.repo';

/** An open-ended rule without subscription_id (an import) still runs: it has no last day yet. */
export const OPEN_END = '9999-12-31';

/** Each rule with the last day the page reads for it. */
const withEnd = (rule: ChangeRule) => ({
  rule,
  starts_on: rule.starts_on,
  ends_on: rule.ends_on ?? OPEN_END,
  first_rule_id: rule.first_rule_id,
});

/**
 * The course's active rules, first the one whose teacher, zone and link the new days take. It leads
 * the latest set, as on the page: the rules a change of teacher ended stay active up to their last
 * day and until the nightly job closes them, and by age they would come first (R-OPEN-01).
 */
export function leadFirst(active: readonly ChangeRule[]): ChangeRule[] {
  const head = latestSet(active.map(withEnd))?.head.rule ?? active[0];
  return head ? [head, ...active.filter((rule) => rule !== head)] : [];
}
