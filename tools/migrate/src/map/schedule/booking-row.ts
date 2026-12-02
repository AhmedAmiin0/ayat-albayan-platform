// Students by guardian phone + name (siblings split, A4); empty teacher means the student's; pure.
import type { NaturalKey, SourceRow } from '../../types.ts';
import { phoneCell, text } from '../../sources/sheets/cells.ts';
import type { IssueInput } from '../../sources/sheets/issues.ts';
import { splitSiblings } from '../../sources/sheets/siblings.ts';
import { testReason } from '../../sources/sheets/test-rows.ts';
import { teacherFromText } from '../../sources/values.ts';
import { type StudentIndex, findStudent } from '../people/match.ts';

function siblingKeys(
  ix: StudentIndex,
  q: { phone: string; raw: string },
): NaturalKey[] | IssueInput {
  const out: NaturalKey[] = [];
  for (const name of splitSiblings(q.raw)) {
    const r = findStudent(ix, { phone: q.phone, name });
    if (!r.ok)
      return { code: 'missing_ref', severity: 'reject', field: 'student', detail: r.reason };
    out.push(r.student.key);
  }
  return out;
}

/** Students the row names, or the reject: test row, bad phone, no name, student not imported. */
export function bookingStudents(row: SourceRow, ix: StudentIndex): NaturalKey[] | IssueInput {
  const phone = phoneCell(row.fields.phone);
  const raw = text(row.fields.name);
  const reason = testReason({
    names: [raw, row.fields.teacher],
    phone: phone.ok ? phone.e164 : null,
  });
  if (reason) return { code: 'test_row', severity: 'reject', detail: reason };
  if (!phone.ok)
    return { code: 'bad_phone', severity: 'reject', field: 'phone', detail: phone.reason };
  if (!raw) return { code: 'missing_field', severity: 'reject', field: 'name' };
  return siblingKeys(ix, { phone: phone.e164, raw });
}

/** Teacher slug: the column when set (unknown text → unknown_teacher), else the student's. */
function bookingTeacher(
  row: SourceRow,
  ix: StudentIndex,
  students: NaturalKey[],
): string | IssueInput {
  const raw = text(row.fields.teacher);
  if (raw) {
    const slug = teacherFromText(raw);
    return slug ?? { code: 'unknown_teacher', severity: 'reject', field: 'teacher' };
  }
  const ids = new Set(students.map((k) => k.key));
  const own = ix.all.find((s) => ids.has(s.key.key) && s.record.refs.teacher_id);
  return (
    own?.record.refs.teacher_id?.key ?? {
      code: 'missing_field',
      severity: 'reject',
      field: 'teacher',
    }
  );
}

/** Students then teacher of one row, or the first reject. */
export function bookingWho(
  row: SourceRow,
  ix: StudentIndex,
): { ok: true; students: NaturalKey[]; teacher: string } | { ok: false; issue: IssueInput } {
  const students = bookingStudents(row, ix);
  if (!Array.isArray(students)) return { ok: false, issue: students };
  const teacher = bookingTeacher(row, ix, students);
  return typeof teacher === 'string'
    ? { ok: true, students, teacher }
    : { ok: false, issue: teacher };
}
