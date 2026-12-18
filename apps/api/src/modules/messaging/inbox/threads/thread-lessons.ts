import type { ThreadLesson, ThreadView } from '@ab/shared';
import type { LessonStatus } from '@ab/catalog';
import { meetingModeOf, usesPlatform } from '@ab/schedule';
import { RIYADH_TZ } from '@ab/time';
import type { Db } from '@/common/db/db.module';

/** How many upcoming lessons the template composer offers. */
const LIMIT = 10;
const OPEN = ['scheduled', 'confirmed'] as const;

interface LessonRow {
  id: string;
  starts_at: string;
  ends_at: string;
  status: LessonStatus;
  meeting_link: string | null;
  teacher: { tz: string; meeting_mode: string | null } | null;
  lesson_students: { student: { name: string } | null }[];
}

/** The recipient's tz, and settings.meeting_link_auto for a teacher with no meeting mode. */
interface LessonAt {
  tz: string;
  auto: boolean;
}

const onPlatform = (row: LessonRow, auto: boolean): boolean =>
  usesPlatform(meetingModeOf(row.teacher?.meeting_mode), auto);

/**
 * A lesson held in our classroom gives a hand-picked `_meet` template no Meet code: it reads as a
 * lesson with no stored link (lessonButtonSlug), as its reminders carry only the classroom link,
 * and is marked `platform`, so the composer asks for no code (the send refuses one).
 */
const toLesson = (row: LessonRow, at: LessonAt): ThreadLesson => ({
  id: row.id,
  starts_at: row.starts_at,
  meeting_link: onPlatform(row, at.auto) ? null : row.meeting_link,
  ...(onPlatform(row, at.auto) && { platform: true }),
  student_names: row.lesson_students.flatMap((ls) => (ls.student ? [ls.student.name] : [])),
  tz: at.tz,
  status: row.status,
  ends_at: row.ends_at,
});

/** What the lessons are looked up by: a thread, or a number with no message yet (KnownNumber). */
export type LessonsOf = Pick<ThreadView, 'guardian_id' | 'guardian_tz' | 'teacher_id'>;

type ReadBy = {
  select: string;
  column: string;
  id: string;
  now: Date;
  teacherId?: string | undefined;
};

async function read(db: Db, by: ReadBy): Promise<LessonRow[]> {
  let query = db.from('lessons').select(by.select).eq(by.column, by.id);
  if (by.teacherId) query = query.eq('teacher_id', by.teacherId);
  const { data, error } = await query
    .in('status', [...OPEN])
    .gt('starts_at', by.now.toISOString())
    .order('starts_at')
    .limit(LIMIT)
    .overrideTypes<LessonRow[], { merge: false }>();
  if (error) throw new Error(`thread lessons read failed: ${error.message}`);
  return data;
}

const GUARDIAN_SELECT =
  'id, starts_at, ends_at, status, meeting_link, teacher:teachers(tz, meeting_mode), lesson_students!inner(student:students!inner(name, guardian_id))';
const TEACHER_SELECT = 'id, starts_at, ends_at, status, meeting_link, teacher:teachers(tz, meeting_mode), lesson_students(student:students(name))';

/** Rule 6: a template's lesson time is picked from these, never typed. */
export async function upcomingLessons(
  db: Db,
  at: { thread: LessonsOf; now: Date; teacherId?: string | undefined; auto: boolean },
): Promise<ThreadLesson[]> {
  const { thread, now, teacherId, auto } = at;
  if (thread.guardian_id) {
    const by = { select: GUARDIAN_SELECT, column: 'lesson_students.student.guardian_id', id: thread.guardian_id, now, teacherId };
    const tz = thread.guardian_tz ?? RIYADH_TZ;
    return (await read(db, by)).map((r) => toLesson(r, { tz, auto }));
  }
  if (!thread.teacher_id) return [];
  const rows = await read(db, { select: TEACHER_SELECT, column: 'teacher_id', id: thread.teacher_id, now, teacherId });
  return rows.map((r) => toLesson(r, { tz: r.teacher?.tz ?? RIYADH_TZ, auto }));
}
