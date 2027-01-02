import type { RuleRowState } from '@/features/messaging/notification-rules/table/use-rule-row';

export interface RenewalOnDialogProps {
  row: Pick<RuleRowState, 'setEnabled' | 'saving' | 'failure'>;
  onClose: () => void;
}
