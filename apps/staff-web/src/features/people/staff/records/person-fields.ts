import { WORK_KINDS, type DepartmentRef, type StaffDepartment } from '@ab/shared';
import { t } from '@ab/web-kit';

const S = t.hr.staff;

/**
 * One that is switched off is not offered to anybody new; `kept`, the one a person is in already,
 * stays a choice of theirs.
 */
export const departmentOptions = (
  groups: readonly StaffDepartment[] = [],
  kept: DepartmentRef | null = null,
) => {
  const offered = groups.filter(({ active, id }) => active && id !== kept?.id);
  return [
    { value: '', label: t.hr.list.noDepartment },
    ...[...(kept ? [kept] : []), ...offered].map(({ id, name }) => ({ value: id, label: name })),
  ];
};

export const WORK_OPTIONS = [
  { value: '', label: t.common.unset },
  ...WORK_KINDS.map((value) => ({ value, label: S.workKinds[value] })),
];

/** What was typed, or null for nothing. */
export const textOf = (typed: string): string | null => typed.trim() || null;
