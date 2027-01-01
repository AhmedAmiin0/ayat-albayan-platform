import type { GenderRuleView } from '@ab/settings';

export interface RuleSavedToastProps {
  /** The rule as it was saved. */
  view: GenderRuleView;
  onDismiss: () => void;
}
