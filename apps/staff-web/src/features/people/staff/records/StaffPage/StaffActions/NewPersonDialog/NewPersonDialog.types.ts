import type { StaffCandidate } from '@ab/shared';

export interface NewPersonDialogProps {
  onClose: () => void;
  onOpen: (staffId: string) => void;
}

export interface NewPersonValues {
  /** Whose account it is; null for somebody without one. */
  who: StaffCandidate | null;
  own_name: string;
  job_title: string;
  department_id: string;
  work_kind: string;
  started_on: string;
}
