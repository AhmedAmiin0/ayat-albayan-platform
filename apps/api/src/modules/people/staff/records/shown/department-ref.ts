import type { DepartmentRef } from '@ab/shared';
import type { StaffPersonRow } from '@/modules/people/staff/records/store';

type InDepartment = Pick<StaffPersonRow, 'department_id' | 'department_name'>;

export const departmentRef = (row: InDepartment): DepartmentRef | null =>
  row.department_id === null || row.department_name === null
    ? null
    : { id: row.department_id, name: row.department_name };
