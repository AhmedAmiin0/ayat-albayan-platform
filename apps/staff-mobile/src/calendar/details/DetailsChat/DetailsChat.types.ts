import type { StaffTree as DetailsRole } from '@ab/client-core';
import type { DetailsChatWho } from './details-chat.schemas';

export interface DetailsChatProps {
  role: DetailsRole;
  who: DetailsChatWho;
  /** The student's or teacher's id; an old cache may lack the teacher's. */
  id: string | undefined;
  name: string;
  /** Closes the sheet before the chat opens (it would open under the modal). */
  onLeave: () => void;
}

export interface DetailsChatLabels {
  label: string;
  accessibilityLabel: string;
}

export interface DetailsChatView extends DetailsChatLabels {
  /** Null: no button (no number, not allowed, or still unknown). */
  phone: string | null;
}
