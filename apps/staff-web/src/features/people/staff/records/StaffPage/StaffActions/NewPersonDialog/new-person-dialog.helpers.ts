import {
  WORK_KINDS,
  workKindSchema,
  type StaffCandidate,
  type StaffCreate,
  type StaffDepartment,
} from '@ab/shared';
import { t } from '@ab/web-kit';
import { HR_ERROR_TEXT } from '@/features/people/staff/api';
import {
  candidateKey,
  roleText,
} from '@/features/people/staff/records/StaffPage/StaffActions/candidates';
import type { NewPersonValues } from './NewPersonDialog.types';

const N = t.hr.newPerson;
const S = t.hr.staff;

export const START: NewPersonValues = {
  who: '',
  own_name: '',
  job_title: '',
  department_id: '',
  work_kind: '',
  started_on: '',
};

/** Nobody known was chosen, so the name and the number are typed. */
export const isOwnPerson = (state: { values: NewPersonValues }): boolean => state.values.who === '';

export const OWN_NAME = { label: N.name, maxLength: 120, messages: HR_ERROR_TEXT, required: true };

export const whoOptions = (candidates: readonly StaffCandidate[]) => [
  { value: '', label: N.whoOwn },
  ...candidates.map((one) => ({
    value: candidateKey(one),
    label: `${one.name} (${roleText(one)})`,
  })),
];

/** One that is switched off stays in old files and is not offered to a new person. */
const departmentOptions = (groups: readonly StaffDepartment[] = []) => [
  { value: '', label: t.hr.list.noDepartment },
  ...groups.filter(({ active }) => active).map(({ id, name }) => ({ value: id, label: name })),
];

const WORK_OPTIONS = [
  { value: '', label: t.common.unset },
  ...WORK_KINDS.map((value) => ({ value, label: S.workKinds[value] })),
];

/** What is chosen from a list, in the order of the form. */
export const choiceFields = (groups: readonly StaffDepartment[] | undefined) =>
  [
    { name: 'department_id', label: N.department, options: departmentOptions(groups) },
    { name: 'work_kind', label: N.workKind, options: WORK_OPTIONS },
  ] as const;

const textOf = (typed: string): string | null => typed.trim() || null;

interface Person {
  candidate: StaffCandidate | undefined;
  /** The typed number once it is one. */
  phone: string | null;
}

/** An account brings its own name and number, so the server takes none beside it. */
const whoOf = (v: NewPersonValues, { candidate, phone }: Person) =>
  candidate === undefined
    ? { teacher_id: null, profile_id: null, own_name: v.own_name, own_phone_e164: phone }
    : {
        teacher_id: candidate.teacher_id,
        profile_id: candidate.profile_id,
        own_name: null,
        own_phone_e164: null,
      };

export const bodyOf = (v: NewPersonValues, person: Person): StaffCreate => ({
  ...whoOf(v, person),
  job_title: textOf(v.job_title),
  department_id: textOf(v.department_id),
  work_kind: workKindSchema.nullable().catch(null).parse(v.work_kind),
  started_on: textOf(v.started_on),
});
