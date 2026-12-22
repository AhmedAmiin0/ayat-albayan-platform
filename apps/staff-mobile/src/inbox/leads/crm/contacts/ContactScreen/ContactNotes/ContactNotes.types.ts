import type { CrmContactNote } from '@ab/shared';

export interface ContactNotesProps {
  /** null while the inbox section is off: stored, never shown. */
  notes: readonly CrmContactNote[] | null;
}
