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
 * Values → PATCH body, validated with the shared schema the API uses. Only the fields that
 * differ from `base` (the values the form loaded) go out, so a stale form never writes old
 * values over an edit made in the edit dialog. A changed `status` goes out with
 * `expected_status: base.status`: a stale form must never undo an automatic move
 * (payment, expiry, attendance) (R-STU-05).
 */
export function toStudentPatch(values: ProfileValues, base: ProfileValues): PatchResult {
  const age = parseAge(values.age);
  if (age === undefined) return { ok: false, error: t.students.ageInvalid };
  const changed = changedKeys(values, base);
  const typed = Object.entries(typedValues(values, age)).filter(([k]) => changed.has(k));
  const r = studentUpdateSchema.safeParse(Object.fromEntries(typed));
  const moved = { status: values.status, loaded: base.status };
  if (r.success) return { ok: true, patch: withStatus(only(r.data, changed), moved) };
  const key = String(r.error.issues[0]?.path[0] ?? '');
  const field = LABEL_OF.get(key) ?? key;
  return { ok: false, error: t.students.invalidField.replace('{field}', field) };
}

const blankToNull = (v: string) => (v.trim() === '' ? null : v.trim());

function typedValues(values: ProfileValues, age: number | null): Record<string, unknown> {
  const { contact_is_self: contactIsSelf, ...text } = values;
  type Entry = [string, string | null];
  const trimmed = Object.entries(text).map(([k, v]): Entry => [k, blankToNull(v)]);
  return { ...Object.fromEntries(trimmed), age, contact_is_self: contactIsSelf };
}

/** Drops what the schema filled in by default (e.g. `program`) for a field the admin left alone. */
function only(parsed: StudentUpdate, changed: Set<string>): StudentUpdate {
  const patch: StudentUpdate = { ...parsed };
  const unchanged = Object.keys(patch).filter((k) => !changed.has(k));
  unchanged.forEach((k) => Reflect.deleteProperty(patch, k));
  return patch;
}

function changedKeys(values: ProfileValues, base: ProfileValues): Set<string> {
  const before = new Map<string, unknown>(Object.entries(base));
  return new Set(Object.entries(values).filter(([k, v]) => v !== before.get(k)).map(([k]) => k));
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
