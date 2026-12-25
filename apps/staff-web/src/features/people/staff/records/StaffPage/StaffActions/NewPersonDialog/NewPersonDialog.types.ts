import type { StaffCandidate } from '@ab/shared';

export interface NewPersonDialogProps {
  /** Those with an account or a teacher row who are not on the staff list. */
  candidates: readonly StaffCandidate[];
  onClose: () => void;
  onOpen: (staffId: string) => void;
}

export interface NewPersonValues {
  /** Which candidate, by key; empty for somebody without an account. */
  who: string;
  own_name: string;
  job_title: string;
  department_id: string;
  work_kind: string;
  started_on: string;
}
