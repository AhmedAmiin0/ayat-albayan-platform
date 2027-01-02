import type { StaffFile } from '@ab/shared';

export interface FactsTabProps {
  person: StaffFile;
  /** null: this caller changes nothing. */
  onEdit: (() => void) | null;
}
