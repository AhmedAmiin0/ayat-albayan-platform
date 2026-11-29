import { studentUpdateSchema, type StudentUpdate } from '@ab/shared';
import type { Gender, Program, StudentStatus } from '@ab/catalog';
import { t } from '@ab/web-kit';
import { parseAge } from '@/features/people/students/create/create-student';
import type { StudentProfile } from '@ab/shared';

/** Editable profile fields (R-STU-05). Inputs hold strings; '' means "not set". */
export interface ProfileValues {
  name: string;
  age: string;
  gender: Gender | '';
  program: Program;
  status: StudentStatus;
  teacher_id: string;
  tz: string;
  level: string;
  memorized: string;
  goal: string;
  riwaya: string;
  meeting_link_override: string;
  notes: string;
  /** False means the number belongs to the guardian (docs/30 §1). */
  contact_is_self: boolean;
}

export const PROFILE_LABELS: Record<keyof ProfileValues, string> = {
  name: t.students.name,
  age: t.students.age,
  gender: t.students.gender,
  program: t.students.program,
  status: t.students.status,
  teacher_id: t.students.teacher,
  tz: t.students.tz,
  level: t.students.level,
  memorized: t.students.memorized,
  goal: t.students.goal,
  riwaya: t.students.riwaya,
  meeting_link_override: t.students.meetingLink,
  notes: t.students.notes,
  contact_is_self: t.familyAuth.contactIsSelf.label,
};

const LABEL_OF = new Map<string, string>(Object.entries(PROFILE_LABELS));

const orBlank = <T extends string>(v: T | null | undefined): T | '' => v ?? '';
const ageText = (age: number | null | undefined) => (typeof age === 'number' ? String(age) : '');

export function toProfileValues(p: StudentProfile): ProfileValues {
  return {
    name: p.name,
    age: ageText(p.age),
    gender: orBlank(p.gender),
    program: p.program,
    status: p.status,
    teacher_id: orBlank(p.teacher_id),
    tz: p.tz,
    level: orBlank(p.level),
    memorized: orBlank(p.memorized),
    goal: orBlank(p.goal),
    riwaya: orBlank(p.riwaya),
    meeting_link_override: orBlank(p.meeting_link_override),
    notes: orBlank(p.notes),
    contact_is_self: p.contact_is_self === true,
  };
}

export type PatchResult = { ok: true; patch: StudentUpdate } | { ok: false; error: string };

/**
 * Values → PATCH body, validated with the shared schema the API uses. `status` goes out only when
 * the admin changed it from `loaded` (the status the form loaded), together with `expected_status:
 * loaded`: a stale form must never undo an automatic move (payment, expiry, attendance) (R-STU-05).
 */
export function toStudentPatch(values: ProfileValues, loaded: StudentStatus): PatchResult {
  const age = parseAge(values.age);
  if (age === undefined) return { ok: false, error: t.students.ageInvalid };
  const { contact_is_self: contactIsSelf, ...text } = values;
  const raw: Record<string, unknown> = Object.fromEntries(
    Object.entries({ ...text, age: '' }).map(([k, v]) => [k, v.trim() === '' ? null : v.trim()]),
  );
  raw.age = age;
  raw.contact_is_self = contactIsSelf;
  const r = studentUpdateSchema.safeParse(raw);
  if (r.success) return { ok: true, patch: withStatus(r.data, { status: values.status, loaded }) };
  const key = String(r.error.issues[0]?.path[0] ?? '');
  const field = LABEL_OF.get(key) ?? key;
  return { ok: false, error: t.students.invalidField.replace('{field}', field) };
}

function withStatus(
  parsed: StudentUpdate,
  { status, loaded }: { status: StudentStatus; loaded: StudentStatus },
): StudentUpdate {
  const rest: StudentUpdate = { ...parsed };
  delete rest.status;
  delete rest.expected_status;
  return status === loaded ? rest : { ...rest, status, expected_status: loaded };
}
