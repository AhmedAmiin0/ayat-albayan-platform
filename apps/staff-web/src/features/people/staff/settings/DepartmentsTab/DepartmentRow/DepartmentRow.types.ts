import type { StaffDepartment } from '@ab/shared';

export interface DepartmentRowProps {
  department: StaffDepartment;
  /** null: this caller changes nothing. */
  onEdit: ((department: StaffDepartment) => void) | null;
}
