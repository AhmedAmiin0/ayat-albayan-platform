import type { GenderRuleView } from '@ab/settings';

export interface RuleStateProps {
  /** Nothing until the rule has been read once. */
  view: GenderRuleView | undefined;
  isFailed: boolean;
  onRetry: () => void;
}
