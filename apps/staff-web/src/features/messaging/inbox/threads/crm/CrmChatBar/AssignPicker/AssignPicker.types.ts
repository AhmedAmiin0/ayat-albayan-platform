import type { CrmInboxPerson } from '@ab/shared';

export interface AssignPickerProps {
  /** The owner now; null = nobody. */
  value: string | null;
  people: readonly CrmInboxPerson[];
  disabled: boolean;
  onPick: (id: string | null) => void;
}
