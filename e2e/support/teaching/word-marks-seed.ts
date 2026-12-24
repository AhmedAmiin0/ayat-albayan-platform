import { family, userId, type Tx } from '../core/rls';
import { USERS } from '../core/users';

// Seed of the lesson_word_marks RLS spec (migration 20261219000110): the e2e teacher's lesson with
// one student, a second teacher login, the student's guardian login and another family's.

async function login(
  tx: Tx,
  input: { tag: string; role: 'guardian' | 'teacher' },
): Promise<string> {
  const [u] = await tx<{ id: string }[]>`insert into auth.users (id, email)
    values (gen_random_uuid(), ${`${input.tag}@e2e.local`}) returning id`;
  if (!u) throw new Error('auth user not written');
  await tx`insert into public.profiles (id, role, full_name)
    values (${u.id}, ${input.role}::public.user_role, ${input.tag})`;
  return u.id;
}

async function guardianOf(tx: Tx, input: { tag: string; phone: string }): Promise<string> {
  const id = await login(tx, { tag: input.tag, role: 'guardian' });
  await tx`update public.guardians set profile_id = ${id} where phone_e164 = ${input.phone}`;
  return id;
}

export interface WordMarksSeed {
  teacher: string;
  otherTeacher: string;
  guardian: string;
  otherGuardian: string;
  admin: string;
  lessonId: string;
  studentId: string;
  /** The lesson's second student. */
  otherStudentId: string;
  teacherId: string;
}

export async function seedWordMarks(tx: Tx): Promise<WordMarksSeed> {
  const teacher = await userId(tx, USERS.teacher.email);
  const [t] = await tx<
    { id: string }[]
  >`select id from public.teachers where profile_id = ${teacher}`;
  if (!t) throw new Error('teacher row missing (global setup)');
  const otherTeacher = await login(tx, { tag: 'wm-teacher', role: 'teacher' });
  await tx`insert into public.teachers (display_name_ar, gender, programs, tz, profile_id)
    values ('معلمة أخرى', 'female', '{quran}', 'Asia/Riyadh', ${otherTeacher})`;
  const studentId = await family(tx, { phone: '+966500000731', teacherId: t.id });
  const otherKid = await family(tx, { phone: '+966500000732', teacherId: t.id });
  const guardian = await guardianOf(tx, { tag: 'wm-guardian', phone: '+966500000731' });
  const otherGuardian = await guardianOf(tx, { tag: 'wm-other', phone: '+966500000732' });
  const [l] = await tx<{ id: string }[]>`insert into public.lessons (teacher_id, starts_at, ends_at)
    values (${t.id}, now() - interval '1 hour', now() - interval '30 minutes') returning id`;
  if (!l) throw new Error('lesson not written');
  await tx`insert into public.lesson_students (lesson_id, student_id)
    values (${l.id}, ${studentId}), (${l.id}, ${otherKid})`;
  const admin = await userId(tx, USERS.admin.email);
  const people = { teacher, otherTeacher, guardian, otherGuardian, admin };
  return { ...people, lessonId: l.id, studentId, otherStudentId: otherKid, teacherId: t.id };
}

/** The lesson's report reached the family: submitted, sent, its PDF ready (portal_reports). */
export async function sendReport(tx: Tx, s: WordMarksSeed): Promise<void> {
  await tx`insert into public.lesson_reports (lesson_id, student_id, teacher_id, attendance, status,
      submitted_at, version, sent_at, pdf_status)
    values (${s.lessonId}, ${s.studentId}, ${s.teacherId}, 'on_time', 'submitted', now(), 1, now(), 'ready')`;
}
