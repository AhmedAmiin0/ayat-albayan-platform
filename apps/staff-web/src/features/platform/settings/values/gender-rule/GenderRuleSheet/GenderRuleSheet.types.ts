import type { GenderRuleView } from '@ab/settings';

export interface GenderRuleSheetProps {
  /** The rule as it stands now: a new reading reaches the open drawer. */
  view: GenderRuleView;
  onClose: () => void;
  onSaved: (now: GenderRuleView) => void;
}
