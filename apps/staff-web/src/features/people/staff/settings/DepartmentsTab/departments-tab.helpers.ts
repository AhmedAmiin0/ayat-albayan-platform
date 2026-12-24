import { t } from '@ab/web-kit';

const C = t.hr.departments.columns;

export const DEPARTMENT_HEADS = [
  { label: C.name },
  { label: C.leader },
  { label: C.people },
  { label: C.edit, hidden: true },
];
