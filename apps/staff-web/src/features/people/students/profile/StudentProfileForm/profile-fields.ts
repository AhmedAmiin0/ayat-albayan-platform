import { GENDERS, PROGRAMS, STUDENT_STATUSES } from '@ab/catalog';
import { t, teacherLabel } from '@ab/web-kit';
import type {
  FieldName,
  SelectName,
  SelectOption,
  TeacherChoice,
} from './StudentProfileForm.types';

export const FIELDS: FieldName[] = [
  'name',
  'age',
  'gender',
  'status',
  'teacher_id',
  'program',
  'level',
  'memorized',
  'goal',
  'riwaya',
  'tz',
  'meeting_link_override',
  'notes',
];
export const HINTS: Partial<Record<FieldName, string>> = {
  meeting_link_override: t.students.meetingLinkHint,
};
const SELECTS: readonly FieldName[] = ['gender', 'program', 'status', 'teacher_id'];
export const isSelect = (name: FieldName): name is SelectName => SELECTS.includes(name);

/** The status picked, or undefined for every other select. */
export const statusOf = (name: SelectName, value: string) =>
  name === 'status' ? STUDENT_STATUSES.find((s) => s === value) : undefined;

export const selectOptions = (
  teachers: readonly TeacherChoice[],
): Record<SelectName, SelectOption[]> => ({
  gender: [
    { value: '', label: '—' },
    ...GENDERS.map((g) => ({ value: g, label: t.enums.gender[g] })),
  ],
  program: PROGRAMS.map((p) => ({ value: p, label: t.enums.program[p] })),
  status: STUDENT_STATUSES.map((s) => ({ value: s, label: t.enums.studentStatus[s] })),
  teacher_id: [
    { value: '', label: t.students.noTeacher },
    ...teachers.map((tc) => ({ value: tc.id, label: teacherLabel(tc) })),
  ],
});

const LTR: readonly FieldName[] = ['meeting_link_override', 'age'];

/** Links and the age read left to right; the age is a number. */
export function inputProps(name: FieldName) {
  const age = name === 'age';
  return {
    dir: LTR.includes(name) ? ('ltr' as const) : undefined,
    type: age ? 'number' : 'text',
    inputMode: age ? ('numeric' as const) : undefined,
  };
}
