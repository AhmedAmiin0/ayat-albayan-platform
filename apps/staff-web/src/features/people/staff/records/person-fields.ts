import { WORK_KINDS, type DepartmentRef, type StaffDepartment } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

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

export const JOB_TITLE = { label: t.hr.newPerson.jobTitle, maxLength: 80 };
export const FIRST_DAY = { label: t.hr.newPerson.startedOn, type: 'date', dir: 'ltr' } as const;

/** What was typed, or null for nothing. */
export const textOf = (typed: string): string | null => typed.trim() || null;

/** Where somebody lives, as the forms and the file name it; null: nobody said yet. */
const residenceSchema = z.enum(['inside', 'abroad', 'unset']);
export type Residence = z.infer<typeof residenceSchema>;
export const RESIDENCE_OPTIONS = residenceSchema.options.map((value) => ({
  value,
  label: t.hr.file.residences[value],
}));

const OF_ANSWER = new Map<boolean | null, Residence>([
  [true, 'abroad'],
  [false, 'inside'],
]);
export const residenceOf = (livesAbroad: boolean | null): Residence =>
  OF_ANSWER.get(livesAbroad) ?? 'unset';
