import { countedOnSchema } from './counted-on.schemas';

// Readers of schedule_rules.counted_on ask only whether it is the child's private package, so a
// mark added later stays off the package without a second round through them.

/** A rule as a query embeds it; a lesson without a rule has none. */
type MarkedRule = { counted_on?: string | null } | null | undefined;

const { package: PACKAGE } = countedOnSchema.enum;

/** The lessons of this rule count on the private package: also a lesson without a rule. */
export const countsOnPackage = (rule: MarkedRule): boolean =>
  (rule?.counted_on ?? PACKAGE) === PACKAGE;
