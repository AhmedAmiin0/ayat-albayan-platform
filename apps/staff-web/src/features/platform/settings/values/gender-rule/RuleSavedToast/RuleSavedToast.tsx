import { Toast } from '@ab/web-kit';
import type { RuleSavedToastProps } from './RuleSavedToast.types';
import { useRuleSavedToast } from './use-rule-saved-toast';

/** Says the rule is saved, and leads to the girls whom a man still teaches; there is no undo. */
export function RuleSavedToast(props: RuleSavedToastProps) {
  const toast = useRuleSavedToast(props);
  return <Toast {...toast} />;
}
