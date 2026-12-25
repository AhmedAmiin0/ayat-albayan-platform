import type { BroadcastParams } from '@ab/shared';

export interface SlotFieldProps {
  slot: string;
  label: string;
  value: BroadcastParams[string];
  text: string;
  sources: readonly { value: 'first_name' | 'text'; label: string }[];
  /** The fixed text holds a digit (rule 2). */
  hasDigit: boolean;
  onSource: (source: 'first_name' | 'text') => void;
  onText: (text: string) => void;
}
