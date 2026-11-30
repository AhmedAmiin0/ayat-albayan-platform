import type { NotificationEntryView } from '@ab/shared';
import type { RuleRowState } from '@/features/messaging/notification-rules/table/use-rule-row';

export type Asking = 'family-on' | 'family-off' | 'essential-off' | null;

export interface LiveSwitchProps {
  entry: NotificationEntryView;
  row: RuleRowState;
}

export interface LiveSwitchState {
  name: string;
  asking: Asking;
  /** A save failed for a reason other than the typed confirmation. */
  failed: boolean;
  reach: string;
  change: (on: boolean) => void;
  close: () => void;
}
