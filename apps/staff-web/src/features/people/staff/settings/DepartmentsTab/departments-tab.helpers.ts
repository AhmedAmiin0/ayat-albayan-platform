import type { StaffDepartments } from '@ab/shared';
import { t } from '@ab/web-kit';

const C = t.hr.departments.columns;

export const DEPARTMENT_HEADS = [
  { label: C.name },
  { label: C.leader },
  { label: C.people },
  { label: C.edit, hidden: true },
];

export const hasNobody = ({ items, without }: StaffDepartments): boolean =>
  items.length === 0 && without === 0;
