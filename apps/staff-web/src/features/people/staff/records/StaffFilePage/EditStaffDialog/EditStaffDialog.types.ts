import type { StaffCandidate, StaffFile, StaffPerson } from '@ab/shared';
import type { Residence } from '@/features/people/staff/records/person-fields';

export interface EditStaffDialogProps {
  person: StaffFile;
  onClose: () => void;
}

export interface EditValues {
  /** Whose account the file is tied to; null for nobody's. */
  who: StaffCandidate | null;
  own_name: string;
  job_title: string;
  department_id: string;
  manager: StaffPerson | null;
  work_kind: string;
  residence: Residence;
  started_on: string;
}

/** The form's values with what they do not hold themselves. */
export interface Edited {
  values: EditValues;
  /** null: no number. */
  phone: string | null;
  /** The chosen account, while it is still without a file. */
  account?: StaffCandidate | undefined;
}
