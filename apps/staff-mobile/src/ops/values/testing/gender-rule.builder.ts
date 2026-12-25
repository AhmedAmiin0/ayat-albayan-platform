import type { GenderRuleView } from '@ab/settings';

/** Only women teach girls, never changed, open to the reader, and no girl has a man. */
export const aRule = (over: Partial<GenderRuleView> = {}): GenderRuleView => ({
  on: true,
  changed: null,
  may_change: true,
  second: null,
  girls_with_man: 0,
  ...over,
});
