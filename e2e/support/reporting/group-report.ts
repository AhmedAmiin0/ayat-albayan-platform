import { startedToday } from '../finance/money';
import { resetAbrar, seedFamily, seedLesson, withSql } from '../core/schedule';

// One lesson of the e2e teacher with two students of two families (invented names).

const DAY = 86_400_000;

export interface SeededStudent {
  id: string;
  name: string;
  guardianId: string;
}

export interface GroupLesson {
  teacherId: string;
  lessonId: string;
  /** In the order of the form's row (by name). */
  first: SeededStudent;
  second: SeededStudent;
}

async function child(guardian: string, name: string): Promise<SeededStudent> {
  const { guardianId, studentIds } = await seedFamily(guardian, [name]);
  const [id] = studentIds;
  if (!id) throw new Error('student not written');
  return { id, name, guardianId };
}

/** `daysAgo`: an old lesson is among the first rows of the admin's list (oldest first). */
export async function seedGroupLesson(daysAgo = 0): Promise<GroupLesson> {
  const teacherId = await resetAbrar();
  const first = await child('أم أروى', 'أروى');
  const second = await child('أم يمنى', 'يمنى');
  const startsAt = new Date(startedToday().getTime() - daysAgo * DAY);
  const lessonId = await seedLesson({ teacherId, studentId: first.id, startsAt, minutes: 45 });
  await withSql(
    (sql) => sql`
    insert into public.lesson_students (lesson_id, student_id) values (${lessonId}, ${second.id})`,
  );
  return { teacherId, lessonId, first, second };
}

/** The families' queued report messages: for whom, and whose name each one says. */
export async function reportMessages(lessonId: string) {
  return withSql(
    (sql) => sql<{ guardian: string; student: string }[]>`
    select guardian_id as guardian, template_params ->> '1' as student from public.messages
    where lesson_id = ${lessonId} and dedup_key like 'report_ready:%' order by created_at`,
  );
}

/** The report's first submit moved back, as if the teacher's time to correct had passed. */
export async function closeWindow(reportId: string): Promise<void> {
  await withSql(
    (sql) => sql`
    update public.lesson_reports set submitted_at = submitted_at - interval '31 minutes'
    where id = ${reportId}`,
  );
}
