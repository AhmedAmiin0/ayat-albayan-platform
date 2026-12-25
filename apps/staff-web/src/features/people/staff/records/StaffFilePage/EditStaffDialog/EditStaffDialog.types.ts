import type { StaffFile, StaffPerson } from '@ab/shared';
import type { Residence } from '@/features/people/staff/records/person-fields';

export interface EditStaffDialogProps {
  person: StaffFile;
  onClose: () => void;
}

export interface EditValues {
  own_name: string;
  job_title: string;
  department_id: string;
  manager: StaffPerson | null;
  work_kind: string;
  residence: Residence;
  started_on: string;
}

/** The form's values with the number, which its own field holds; null: no number. */
export interface Edited {
  values: EditValues;
  phone: string | null;
}
