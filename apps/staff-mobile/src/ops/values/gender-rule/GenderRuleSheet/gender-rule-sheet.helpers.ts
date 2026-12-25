import type { GenderRuleView } from '@ab/settings';

/** Stands in until the rule is read; the sheet shows none of it. */
export const NOT_READ: GenderRuleView = {
  on: true,
  changed: null,
  may_change: false,
  second: null,
  girls_with_man: 0,
};
