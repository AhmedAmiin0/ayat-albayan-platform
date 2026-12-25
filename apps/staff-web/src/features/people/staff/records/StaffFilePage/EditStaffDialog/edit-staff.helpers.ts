import type { PhoneCheck } from '@ab/client-core';
import { workKindSchema, type StaffDepartment, type StaffFile } from '@ab/shared';
import { t } from '@ab/web-kit';
import { changedFields } from '@/features/people/staff/api';
import { residenceOf, textOf, type Residence } from '@/features/people/staff/records/person-fields';
import type { Edited, EditValues } from './EditStaffDialog.types';

const N = t.hr.newPerson;

export const EDIT_FIELDS = [
  'who',
  'own_name',
  'job_title',
  'department_id',
  'manager',
  'work_kind',
  'residence',
  'started_on',
] as const satisfies readonly (keyof EditValues)[];

const UNFINISHED: readonly PhoneCheck['state'][] = ['bad', 'typing'];
/** A number that is not one yet is said on the form; none at all is allowed. */
export const phoneIssues = ({ state }: PhoneCheck) =>
  UNFINISHED.includes(state) ? [{ path: '', message: 'invalid_length' }] : [];

/** Whoever has a teacher row or an account is named there, not on their file. */
export const isLinked = ({ teacher_id, profile_id }: StaffFile): boolean =>
  teacher_id !== null || profile_id !== null;

/** The leader of the department counts without being anybody's choice, so the form starts empty. */
const ownManager = ({ manager_id, manager }: StaffFile) => (manager_id === null ? null : manager);

export const startOf = (file: StaffFile): Edited => ({
  phone: file.phone_e164,
  values: {
    who: null,
    own_name: file.name,
    job_title: file.job_title ?? '',
    department_id: file.department?.id ?? '',
    manager: ownManager(file),
    work_kind: file.work_kind ?? '',
    residence: residenceOf(file.lives_abroad),
    started_on: file.started_on ?? '',
  },
});

const E = t.hr.file.edit;
/** Whom «nobody» leads to: the leader of the chosen department, never the person themselves. */
export function leaderHint(personId: string, department: StaffDepartment | undefined): string {
  const leader = department?.leader ?? null;
  const counts = leader !== null && leader.id !== personId;
  return counts ? E.managerHintNamed.replace('{name}', leader.name) : E.managerHint;
}

/** Named as the roles page names the right. */
export const needsRightText = (): string =>
  E.needsRight.replace('{right}', t.permissions.items['staff.papers']);

const LIVES_ABROAD: Readonly<Record<Residence, boolean | null>> = {
  unset: null,
  inside: false,
  abroad: true,
};

const jobOf = (v: EditValues) => ({
  job_title: textOf(v.job_title),
  department_id: textOf(v.department_id),
  manager_id: v.manager?.id ?? null,
  work_kind: workKindSchema.nullable().catch(null).parse(v.work_kind),
  lives_abroad: LIVES_ABROAD[v.residence],
  started_on: textOf(v.started_on),
});

/** An account brings its own name and number, so none is sent beside it. */
const whoOf = ({ values, phone, account }: Edited) =>
  account === undefined
    ? { own_name: values.own_name.trim(), own_phone_e164: phone }
    : { teacher_id: account.teacher_id, profile_id: account.profile_id };

/** The form as the stored row; who it is only of somebody whose file has no account yet. */
export const rowOf = (edited: Edited, linked: boolean) => ({
  ...(linked ? {} : whoOf(edited)),
  ...jobOf(edited.values),
});

const LABELS = new Map([
  ['own_name', N.name],
  ['own_phone_e164', N.phone],
  ['job_title', N.jobTitle],
  ['department_id', N.department],
  ['manager_id', t.hr.list.columns.manager],
  ['work_kind', N.workKind],
  ['lives_abroad', t.hr.file.residence],
  ['started_on', N.startedOn],
]);

/** The fields somebody else changed between two readings of one file, by their labels. */
export function theirChanges(before: StaffFile, now: StaffFile): string[] {
  const linked = isLinked(now);
  const changes = changedFields(rowOf(startOf(now), linked), rowOf(startOf(before), linked));
  return Object.keys(changes).flatMap((key) => LABELS.get(key) ?? []);
}

/**
 * What was typed stays, a name or number that an account now hides too: they show again without it.
 * A field nobody typed in shows what is stored now.
 */
export function keepTyped(mine: Edited, before: StaffFile, now: StaffFile): Edited {
  const row = rowOf({ ...mine, account: undefined }, false);
  const typed = Object.keys(changedFields(row, rowOf(startOf(before), false)));
  const stored = startOf(now);
  const from = (key: string): Edited => (typed.includes(key) ? mine : stored);
  return {
    phone: from('own_phone_e164').phone,
    values: {
      who: isLinked(now) ? null : mine.values.who,
      own_name: from('own_name').values.own_name,
      job_title: from('job_title').values.job_title,
      department_id: from('department_id').values.department_id,
      manager: from('manager_id').values.manager,
      work_kind: from('work_kind').values.work_kind,
      residence: from('lives_abroad').values.residence,
      started_on: from('started_on').values.started_on,
    },
  };
}

const C = t.hr.file.changed;
export const changedText = (fields: readonly string[]): string =>
  fields.length === 0 ? C.plain : C.fields.replace('{fields}', fields.join(t.common.listSeparator));
