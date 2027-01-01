import type { GenderRuleView } from '@ab/settings';

export interface ChangeRuleButtonProps {
  view: GenderRuleView | undefined;
  onOpen: () => void;
}
