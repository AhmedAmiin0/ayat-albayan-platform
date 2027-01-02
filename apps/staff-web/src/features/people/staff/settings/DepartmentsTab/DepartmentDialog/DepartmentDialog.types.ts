import type { StaffDepartment, StaffPerson } from '@ab/shared';

export interface DepartmentDialogProps {
  /** null: a new department. */
  department: StaffDepartment | null;
  onClose: () => void;
}

export interface DepartmentValues {
  name: string;
  leader: StaffPerson | null;
  active: boolean;
}
