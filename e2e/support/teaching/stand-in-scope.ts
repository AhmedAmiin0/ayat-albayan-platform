import { family, type Tx } from '../core/rls';
import { setSettingTx } from '../finance/pay-rule';
import { teacher } from '../people/hr';
import { lessonAt } from './stand-in';

// A regular teacher, a stand-in and one subscribed student for stand-in-scope*.sql.spec.ts
// (docs/83-hr.md §5.10). Rolled back by the caller; every person here is invented.

const FAMILY = '+966500000985';

export const partOn = (tx: Tx, on: boolean) => setSettingTx(tx, 'hr_leave_lessons_enabled', on);

export async function scopeWorld(tx: Tx) {
  const regular = await teacher(tx, { name: 'معلمة الحلقة' });
  const standIn = await teacher(tx, { name: 'المعلمة البديلة', phone: '+966500000986' });
  const student = await family(tx, { phone: FAMILY, teacherId: regular, status: 'active' });
  const give = async (at: number, standInFor: string | null = regular) => {
    const lesson = await lessonAt(tx, { teacher: standIn, at, student });
    await tx`update public.lessons set stand_in_for = ${standInFor} where id = ${lesson}`;
    return lesson;
  };
  const has = async (id: string) => {
    const [row] = await tx<{ has: boolean; listed: boolean }[]>`select
      public.teacher_has_student(${id}, ${student}) as has,
      ${student} in (select public.teacher_student_ids(${id})) as listed`;
    if (!row || row.has !== row.listed) throw new Error('two answers to one question');
    return row.has;
  };
  const familyPhone = async (id: string) => {
    const rows = await tx`select phone_e164 from public.teacher_thread_phones(${id})
      where phone_e164 = ${FAMILY}`;
    return rows.length > 0;
  };
  return { regular, standIn, student, give, has, familyPhone };
}

/** What the teacher reads of this child: the file, and the phone of the family. */
export async function readsOf(tx: Tx, input: { teacher: string; child: string }) {
  const [row] = await tx<{ file: boolean; phone: boolean }[]>`select
    ${input.child} in (select public.teacher_student_ids(${input.teacher})) as file,
    exists (select 1 from public.teacher_thread_phones(${input.teacher}) p
              join public.guardians g on g.phone_e164 = p.phone_e164
              join public.students s on s.guardian_id = g.id
             where s.id = ${input.child}) as phone`;
  return row;
}
