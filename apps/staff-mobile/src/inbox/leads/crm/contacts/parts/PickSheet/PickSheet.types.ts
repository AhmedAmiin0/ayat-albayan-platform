import type { FilterPill } from '@ab/mobile-kit';

export interface PickSheetProps {
  open: boolean;
  title: string;
  testID: string;
  choices: readonly FilterPill<string>[];
  /** The apply button's word. */
  confirm: string;
  /** Shown above the choices (what the action will do). */
  notes?: readonly string[] | undefined;
  /** The last attempt's refusal, inside the sheet the person is looking at. */
  error?: string | null | undefined;
  busy?: boolean;
  onConfirm: (value: string) => void;
  onClose: () => void;
}
