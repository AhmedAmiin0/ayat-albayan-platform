import {
  type SalesStudentLesson,
  type SalesStudentSchedule,
  SCHEDULE_DAYS,
  SCHEDULE_LIMIT,
} from '@ab/shared';
import { DAY_MS } from '@ab/time';
import { type SalesScheduleRow, toScheduleLesson, toWeeklySlot, type WeeklyRuleRow, withMine } from '@/modules/sales/sales';

// Whitelists: a rule's link or subscription and a lesson's link never reach sales (migration 187).

/** The way in is dropped here, so the academy switches do not matter. */
const NO_ACADEMY = { meeting_link_auto: false, trial_lessons_platform: false } as const;

export function scheduleWindow(now: Date): { from: Date; to: Date; limit: number } {
  return { from: now, to: new Date(now.getTime() + SCHEDULE_DAYS * DAY_MS), limit: SCHEDULE_LIMIT };
}

/** The sales schedule's lesson (trial / makeup badges, `mine` on her students) without the way in. */
function toStudentLesson(row: SalesScheduleRow, own: ReadonlySet<string>): SalesStudentLesson {
  const l = toScheduleLesson(row, NO_ACADEMY);
  const lesson = { id: l.id, starts_at: l.starts_at, ends_at: l.ends_at, status: l.status, trial: l.trial, makeup: l.makeup };
  return withMine({ ...lesson, teacher: l.teacher, students: l.students }, own);
}

interface ScheduleParts {
  rules: readonly WeeklyRuleRow[];
  lessons: readonly SalesScheduleRow[];
  /** Her students (SalesOwnership.studentIds). */
  own: readonly string[];
  /** The student's own zone (students.tz). */
  studentTz: string;
}

/** Weekly slots by next start, then upcoming lessons by start. */
export function toStudentSchedule(p: ScheduleParts, now: Date): SalesStudentSchedule {
  const weekly = p.rules.flatMap((r) => toWeeklySlot(r, now) ?? []);
  weekly.sort((a, b) => (a.next[0] ?? '').localeCompare(b.next[0] ?? ''));
  const own = new Set(p.own);
  const upcoming = [...p.lessons].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)).slice(0, SCHEDULE_LIMIT);
  return { student_tz: p.studentTz, weekly, upcoming: upcoming.map((row) => toStudentLesson(row, own)) };
}
