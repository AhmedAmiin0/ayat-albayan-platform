import { isOpenLesson, OPEN_LESSON_STATUSES } from '@ab/schedule';
import type { LessonStatus } from '@ab/catalog';
import type { Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { onPackage, PACKAGE_RULE } from '@/common/db/on-package';
import type { AskedLesson, FamilySince } from './guardian-lesson.types';
import type { ReplyWindow } from './webhook.types';

const SELECT = `lesson_id, lesson:lessons!inner(status, ${PACKAGE_RULE})` as const;
const SENT = ['sent', 'delivered', 'read', 'sent_manually'] as const;
/** Far more than one family gets about its lessons within the reply window. */
const LIMIT = 50;

interface Asked extends ReplyWindow {
  statuses: readonly LessonStatus[];
  limit: number;
}

async function asked(db: Db, { statuses, limit, ...input }: Asked) {
  const sent = db
    .from('messages')
    .select(SELECT)
    .eq('direction', 'outbound')
    .eq('phone_e164', input.phone)
    .in('status', SENT)
    .gt('created_at', input.since.toISOString())
    .lte('created_at', input.until.toISOString())
    .in('lesson.status', statuses);
  const latest = onPackage(sent, 'lesson').order('created_at', { ascending: false }).limit(limit);
  return rows(await latest);
}

/**
 * docs/12 §3.5: never a message after the reply, e.g. a back-filled yes; else null. A group's
 * reminder is passed over: nobody confirms a group, so the yes was for the lesson before it.
 */
export async function recentAskedLesson(db: Db, input: ReplyWindow): Promise<string | null> {
  const found = await asked(db, { ...input, statuses: OPEN_LESSON_STATUSES, limit: 1 });
  return found[0]?.lesson_id ?? null;
}

/** The same with the lessons that moved away among them, the latest message first. */
export async function recentLessons(db: Db, input: ReplyWindow): Promise<AskedLesson[]> {
  const statuses = [...OPEN_LESSON_STATUSES, 'rescheduled'] as const;
  const found = await asked(db, { ...input, statuses, limit: LIMIT });
  return found.flatMap(({ lesson_id, lesson }) =>
    lesson_id === null ? [] : [{ lesson_id, open: isOpenLesson(lesson.status) }],
  );
}

/** The open lessons of this family's children, from `since` on, that came in place of another. */
export async function tookAPlace(db: Db, { guardianId, since }: FamilySince): Promise<string[]> {
  const found = await db
    .from('lesson_students')
    .select('lesson_id, lesson:lessons!inner(id), student:students!inner(id)')
    .eq('student.guardian_id', guardianId)
    .in('lesson.status', OPEN_LESSON_STATUSES)
    .not('lesson.rescheduled_from_id', 'is', null)
    .gte('lesson.starts_at', since.toISOString())
    .limit(LIMIT);
  return [...new Set(rows(found).map((row) => row.lesson_id))];
}
