interface RuleDays {
  starts_on: string;
  ends_on: string | null;
  first_rule_id: string | null;
}

interface LatestSet<T> {
  endsOn: string;
  latest: T[];
  head: T;
}

/**
 * Capped rules that hold a day: a rule ended before its first day (a change, a cancel) ends the
 * day before it (ends_on = starts_on − 1, migration 20261219000300), maybe after the course's end.
 */
const holdsADay = (rule: RuleDays): boolean =>
  rule.ends_on !== null && rule.ends_on >= rule.starts_on;

/**
 * The latest set of a course's rules: those ending on its last day (a rescheduled or changed rule
 * ended earlier), led by the first one (no first_rule_id). null without a rule that holds a day.
 */
export function latestSet<T extends RuleDays>(rules: readonly T[]): LatestSet<T> | null {
  const deciding = rules.filter(holdsADay);
  const endsOn = deciding
    .map((r) => r.ends_on ?? '')
    .sort()
    .at(-1);
  const latest = deciding.filter((r) => r.ends_on === endsOn);
  const head = latest.find((r) => r.first_rule_id === null) ?? latest[0];
  return endsOn && head ? { endsOn, latest, head } : null;
}
