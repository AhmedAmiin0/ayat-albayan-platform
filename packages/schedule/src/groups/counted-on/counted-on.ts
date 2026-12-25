// What the lessons of a rule are counted on (schedule_rules.counted_on): the child's private
// package, or a seat in a group course. Readers ask only whether it is the package, so a mark
// added later stays off the package without a second round through them.

/** A rule as a query embeds it; a lesson without a rule has none. */
type MarkedRule = { counted_on?: string | null } | null | undefined;

/** The lessons of this rule count on the private package: also a lesson without a rule. */
export const countsOnPackage = (rule: MarkedRule): boolean =>
  (rule?.counted_on ?? 'package') === 'package';
