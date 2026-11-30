import type { SalesScheduleLesson } from '@ab/shared';
import { isCancelledLesson, isOpenLesson, meetingModeOf, usesPlatform } from '@ab/schedule';
import { DAY_MS, dayInZone, dayWallToUtc, RIYADH_TZ } from '@ab/time';
import type { SalesScheduleRow, UpcomingRow } from './sales-schedule.repo';

// Whitelists, not omit-lists: a column added to lessons later never reaches sales.

/** Weekly lessons mean everyone booked has one within this window. */
export const UPCOMING_DAYS = 8;

/** Today's Riyadh calendar day, "YYYY-MM-DD". */
export function riyadhToday(now: Date): string {
  return new Date(dayInZone(now.getTime(), RIYADH_TZ)).toISOString().slice(0, 10);
}

/** The UTC instants bounding a Riyadh day "YYYY-MM-DD": [00:00, 24:00). */
export function riyadhDayRange(date: string): { from: Date; to: Date } {
  const day = Date.parse(`${date}T00:00:00Z`);
  return {
    from: new Date(dayWallToUtc(day, 0, RIYADH_TZ)),
    to: new Date(dayWallToUtc(day, 1440, RIYADH_TZ)),
  };
}

/** From now to UPCOMING_DAYS ahead. */
export function upcomingRange(now: Date): { from: Date; to: Date } {
  return { from: now, to: new Date(now.getTime() + UPCOMING_DAYS * DAY_MS) };
}

/**
 * The way in: the trimmed link (blank → null) and whether the teacher holds it in our classroom.
 */
function wayIn(
  row: SalesScheduleRow,
  academyAuto: boolean,
): Pick<SalesScheduleLesson, 'meeting_link' | 'platform_classroom'> {
  return {
    meeting_link: row.meeting_link?.trim() || null,
    platform_classroom: usesPlatform(meetingModeOf(row.teacher?.meeting_mode), academyAuto),
  };
}

const withTz = (tz: string | null | undefined) => (tz ? { tz } : {});

const NO_TEACHER: SalesScheduleLesson['teacher'] = {
  id: '',
  display_name_ar: '',
  display_name_en: null,
};

const scheduleTeacher = (teacher: SalesScheduleRow['teacher']): SalesScheduleLesson['teacher'] =>
  teacher
    ? {
        id: teacher.id,
        display_name_ar: teacher.display_name_ar,
        display_name_en: teacher.display_name_en,
        ...withTz(teacher.tz),
      }
    : NO_TEACHER;

const scheduleStudents = (row: SalesScheduleRow): SalesScheduleLesson['students'] =>
  row.lesson_students.flatMap(({ student: s }) =>
    s ? [{ id: s.id, code: s.code ?? '', name: s.name, ...withTz(s.tz) }] : [],
  );

/**
 * One lesson for sales. `academyAuto` is settings.meeting_link_auto: the default of a teacher whose
 * meeting_mode is null (same resolver as the admin lessons and the sales teachers).
 */
export function toScheduleLesson(row: SalesScheduleRow, academyAuto: boolean): SalesScheduleLesson {
  return {
    id: row.id,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: row.status,
    trial: row.rule?.package === 'trial',
    makeup: row.makeup_of_id !== null,
    teacher_confirmed_at: row.teacher_confirmed_at ?? null,
    ...wayIn(row, academyAuto),
    teacher: scheduleTeacher(row.teacher),
    students: scheduleStudents(row),
  };
}

/**
 * `mine` on each student she owns (docs/16 rows 36–37): her details sheet opens it and she may move
 * or cancel the lesson.
 */
export function withMine<L extends { students: { id: string }[] }>(
  lesson: L,
  own: ReadonlySet<string>,
): L {
  return {
    ...lesson,
    students: lesson.students.map((s) => (own.has(s.id) ? { ...s, mine: true } : s)),
  };
}

export interface TeacherDayFacts {
  lessons_today: number;
  live_now: boolean;
}

const isRunning = (row: SalesScheduleRow, at: number): boolean =>
  isOpenLesson(row.status) && Date.parse(row.starts_at) <= at && at < Date.parse(row.ends_at);

const counted = (prev: TeacherDayFacts | undefined, running: boolean): TeacherDayFacts => {
  const { lessons_today, live_now } = prev ?? { lessons_today: 0, live_now: false };
  return { lessons_today: lessons_today + 1, live_now: live_now || running };
};

/** Per teacher id: today's lessons (not cancelled) and whether one of them is running now. */
export function teacherDayFacts(
  rows: readonly SalesScheduleRow[],
  now: Date,
): Map<string, TeacherDayFacts> {
  const facts = new Map<string, TeacherDayFacts>();
  const at = now.getTime();
  for (const row of rows) {
    const id = row.teacher?.id;
    // Cancelled lessons are not counted; moved-away ones are never read.
    if (!id || isCancelledLesson(row.status)) continue;
    const running = isRunning(row, at);
    facts.set(id, counted(facts.get(id), running));
  }
  return facts;
}

/** Per student id: the start of their first upcoming open lesson (rows come by start). */
export function nextLessons(rows: readonly UpcomingRow[]): Map<string, string> {
  const next = new Map<string, string>();
  const starts = rows.flatMap((row) =>
    row.lesson_students.map(({ student_id }) => [student_id, row.starts_at] as const),
  );
  for (const [studentId, at] of starts) if (!next.has(studentId)) next.set(studentId, at);
  return next;
}
