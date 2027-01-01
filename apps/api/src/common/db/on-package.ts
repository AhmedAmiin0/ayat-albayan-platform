// The query twin of countsOnPackage (@ab/schedule): a lesson of a group course counts on a seat, so
// reads about the private package leave it out. PACKAGE_RULE embeds the lesson's rule only when it
// is counted on the package; a lesson stays when it has that rule, or no rule at all.

/** Goes into the select of `lessons`, beside any other embed of the rule; it returns no column. */
export const PACKAGE_RULE = 'package_rule:schedule_rules!lessons_rule_id_fkey()' as const;

/** Goes into the select of `lessons` when the reader itself asks countsOnPackage(row.rule). */
export const RULE_MARK = 'rule:schedule_rules!lessons_rule_id_fkey(counted_on)' as const;

interface Filters {
  eq(column: string, value: string): this;
  or(filters: string, options?: { referencedTable?: string }): this;
}

/** Keeps the lessons counted on the package; `lesson` is the embed's path when not the root. */
export function onPackage<Q extends Filters>(query: Q, lesson?: string): Q {
  const path = [lesson, 'package_rule', 'counted_on'].filter(Boolean).join('.');
  const options = lesson ? { referencedTable: lesson } : {};
  return query.eq(path, 'package').or('rule_id.is.null,package_rule.not.is.null', options);
}
