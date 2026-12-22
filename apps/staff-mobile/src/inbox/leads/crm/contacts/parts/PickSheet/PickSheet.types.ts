import type { PickChoice } from '@/inbox/leads/crm/contacts/contacts.types';

export interface PickSheetProps {
  open: boolean;
  title: string;
  testID: string;
  choices: readonly PickChoice[];
  /** The apply button's word. */
  confirm: string;
  /** Shown above the choices (what the action will do). */
  note?: string | undefined;
  busy?: boolean;
  onConfirm: (value: string) => void;
  onClose: () => void;
}
