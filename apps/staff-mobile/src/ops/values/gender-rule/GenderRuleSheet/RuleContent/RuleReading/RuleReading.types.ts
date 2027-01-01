import type { GenderRuleView } from '@ab/settings';

export interface RuleReadingProps {
  view: Pick<GenderRuleView, 'on' | 'changed'>;
}
