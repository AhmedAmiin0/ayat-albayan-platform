import { Note } from '@ab/mobile-kit';
import type { RuleChangeProps } from './RuleChange.types';
import { useRuleChange } from './use-rule-change';

/** The foot of the rule's sheet: its last change, or that there was none. */
export function RuleChange(props: RuleChangeProps) {
  const line = useRuleChange(props);
  return <Note>{line}</Note>;
}
