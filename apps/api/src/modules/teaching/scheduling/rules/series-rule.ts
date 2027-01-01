import { countsOnPackage } from '@ab/schedule';
import { conflict } from '@/common/http/errors';
import type { RuleWithLinks } from '@/modules/teaching/scheduling/schedule.repo';

/**
 * 409 series_rule with the group's id, for the rule of a group course: it holds nobody, so moving,
 * extending or ending it here would write lessons without children. The group's page does that.
 */
export function refuseSeriesRule(rule: RuleWithLinks): void {
  if (!countsOnPackage(rule)) throw conflict('series_rule', { series_id: rule.series_id });
}
