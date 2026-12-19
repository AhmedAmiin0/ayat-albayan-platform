import type { SnoozePreset } from '@ab/client-core';

export interface SnoozeSheetProps {
  open: boolean;
  /** Counted from the server's «now» by the writer (snoozeEnd). */
  onPick: (preset: SnoozePreset) => void;
  onClose: () => void;
}
