import type { FilterPill } from '@ab/mobile-kit';

/** A read on its way, failed with nothing read, or done (its answer may be empty). */
export type PickState = 'loading' | 'failed' | 'done';

/** The read the choices come from. */
export interface PickRead {
  state: PickState;
  onRetry: () => void;
}

export interface PickSheetProps {
  open: boolean;
  title: string;
  testID: string;
  choices: readonly FilterPill<string>[];
  /** The read behind the choices; none when they are known without one. */
  read?: PickRead | undefined;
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
