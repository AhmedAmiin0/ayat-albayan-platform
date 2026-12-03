import type { TimingDraft } from '@/features/messaging/notification-rules/rule-timing';

export type FollowUp = Extract<TimingDraft, { kind: 'follow_up_slots' }>;

export interface FollowUpEditorProps {
  draft: FollowUp;
  onChange: (draft: FollowUp) => void;
  disabled: boolean;
  describedBy: string | undefined;
  invalid: boolean;
}
