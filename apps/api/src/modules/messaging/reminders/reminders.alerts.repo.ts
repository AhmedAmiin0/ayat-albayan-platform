import type { Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import type { ReminderLesson } from './plan/reminders.plan.types';

/**
 * Lesson id → when its teacher's new-student alert (teacher_new_student:<lesson>:<teacher>) was
 * queued. A failed one never reached the teacher, so it does not count.
 */
export async function teacherAlertsOf(
  db: Db,
  lessons: readonly Pick<ReminderLesson, 'id' | 'teacher'>[],
): Promise<Map<string, string>> {
  const keys = lessons.flatMap((l) =>
    l.teacher ? [`teacher_new_student:${l.id}:${l.teacher.id}`] : [],
  );
  if (keys.length === 0) return new Map<string, string>();
  const { data, error } = await db
    .from('messages')
    .select('lesson_id, created_at')
    .in('dedup_key', keys)
    .neq('status', 'failed');
  if (error) throw pgError(error);
  const rows = data.flatMap((m) => (m.lesson_id ? [[m.lesson_id, m.created_at] as const] : []));
  return new Map(rows);
}
