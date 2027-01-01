import type { GenderRuleView } from '@ab/settings';

export interface GenderRuleSheetProps {
  open: boolean;
  onClose: () => void;
  onSaved: (now: GenderRuleView) => void;
}

/** The sheet with the answers, or the second question in a sheet of its own. */
export type RuleStep = 'answers' | 'question';
