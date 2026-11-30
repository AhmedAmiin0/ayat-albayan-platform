import {
  countByKind,
  salesTeacherViewSchema,
  type SalesStudentView,
  type SalesTeacherView,
} from '@ab/shared';
import { meetingModeOf, usesPlatform, type AssistantLessonView } from '@ab/schedule';
import type { SalesLiveRow, SalesStudentRow, SalesTeacherRow } from './sales-academy.repo';
import { asResponse } from '@/common/http/returns';
import type { TeacherDayFacts } from '@/modules/sales/sales/schedule/sales-schedule.mapper';

/**
 * What the schedule adds to a teacher row: today's facts by teacher id, the next lesson by student
 * id.
 */
interface TeacherContext {
  facts: ReadonlyMap<string, TeacherDayFacts>;
  next: ReadonlyMap<string, string>;
  /**
   * settings.meeting_link_auto: the default of a teacher whose meeting_mode is null (migration
   * 490).
   */
  academyAuto?: boolean;
}

const NO_CONTEXT: TeacherContext = { facts: new Map(), next: new Map() };

// Whitelists, not omit-lists (docs/16): a column added to teachers or students later never reaches
// sales.

const todayOf = (ctx: TeacherContext, id: string) => {
  const today = ctx.facts.get(id);
  return { lessons_today: today?.lessons_today ?? 0, live_now: today?.live_now ?? false };
};

const meetingLink = (row: SalesTeacherRow): string | null => row.meeting_link?.trim() || null;

const teacherStudents = (current: SalesTeacherRow['students'], ctx: TeacherContext) =>
  current
    .map((s) => ({
      id: s.id,
      code: s.code ?? '',
      name: s.name,
      program: s.program,
      status: s.status,
      next_lesson_at: ctx.next.get(s.id) ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'));

/** A churned student is no longer the teacher's; meeting link null when unset. */
export function toSalesTeacher(
  row: SalesTeacherRow,
  ctx: TeacherContext = NO_CONTEXT,
): SalesTeacherView {
  const current = row.students.filter((s) => s.status !== 'churned');
  const counts = countByKind(current);
  return asResponse(salesTeacherViewSchema, {
    id: row.id,
    name: row.display_name_ar,
    name_en: row.display_name_en,
    gender: row.gender,
    programs: row.programs,
    ...todayOf(ctx, row.id),
    active_count: counts.active,
    trial_count: counts.trial,
    meeting_link: meetingLink(row),
    platform_classroom: usesPlatform(meetingModeOf(row.meeting_mode), ctx.academyAuto ?? false),
    avatar_url: row.avatar_url ?? null,
    students: teacherStudents(current, ctx),
  });
}

const guardianOf = (row: SalesStudentRow) => ({
  guardian_name: row.guardian?.name ?? '',
  guardian_phone: row.guardian?.phone_e164 || null,
});

export function toSalesStudent(row: SalesStudentRow): SalesStudentView {
  return {
    id: row.id,
    code: row.code ?? '',
    name: row.name,
    status: row.status,
    program: row.program,
    teacher_name: row.teacher?.display_name_ar ?? null,
    ...guardianOf(row),
  };
}

/** Shaped like AssistantHome's row so the web reuses it. */
export function toSalesLive(row: SalesLiveRow): AssistantLessonView {
  return {
    lesson_id: row.id,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: row.status,
    teacher_name: row.teacher?.display_name_ar ?? '',
    student_names: row.lesson_students.flatMap((s) => (s.student ? [s.student.name] : [])),
  };
}
