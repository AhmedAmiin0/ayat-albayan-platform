import type { GenderRuleView } from '@ab/settings';

export interface GenderRuleRowProps {
  /** Under the name while rows of several groups stand together. */
  groupName?: string | undefined;
  phone: boolean;
  onSaved: (now: GenderRuleView) => void;
}
