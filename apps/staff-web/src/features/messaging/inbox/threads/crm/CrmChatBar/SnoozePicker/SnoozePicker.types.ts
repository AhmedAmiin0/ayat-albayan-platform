import type { SnoozePreset } from '@/features/messaging/inbox/threads/crm/crm.schemas';

export interface SnoozePickerProps {
  disabled: boolean;
  onPick: (preset: SnoozePreset) => void;
}
