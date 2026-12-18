import type { SnoozePreset } from '@ab/client-core';

export interface SnoozePickerProps {
  disabled: boolean;
  onPick: (preset: SnoozePreset) => void;
}
