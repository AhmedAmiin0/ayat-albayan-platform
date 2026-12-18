import type { CrmInboxPerson } from '@ab/shared';

export interface AssignSheetProps {
  open: boolean;
  assignee: CrmInboxPerson | null;
  /** null hands the chat back to the unassigned. */
  onPick: (profile: string | null) => void;
  onClose: () => void;
}
