import type { StaffDepartments } from '@ab/shared';
import { t } from '@ab/web-kit';

const C = t.hr.departments.columns;

export const DEPARTMENT_HEADS = [
  { label: C.name },
  { label: C.leader },
  { label: C.people },
  { label: C.edit, hidden: true },
];

/** Until there is a department nobody can be given one, however many wait for theirs. */
export const hasNoDepartment = ({ items }: StaffDepartments): boolean => items.length === 0;
