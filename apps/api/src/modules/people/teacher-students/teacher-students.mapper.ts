import type { TeacherStudentView } from '@ab/shared';
import type { TeacherLessonRow, TeacherStudentRow } from './teacher-students.repo';

const UPCOMING = new Set(['scheduled', 'confirmed']);

/** Every student id on any of the lessons. */
export function studentIdsOf(lessons: readonly TeacherLessonRow[]): Set<string> {
  return new Set(lessons.flatMap((l) => l.lesson_students.map((s) => s.student_id)));
}

/** Earliest scheduled / confirmed lesson at or after `now`, per student (ISO UTC). */
export function nextLessonByStudent(
  lessons: readonly TeacherLessonRow[],
  now: Date,
): Map<string, string> {
  const next = new Map<string, number>();
  const starts = lessons.flatMap((l) => {
    const at = Date.parse(l.starts_at);
    const ahead = UPCOMING.has(l.status) && !Number.isNaN(at) && at >= now.getTime();
    return ahead ? l.lesson_students.map((s) => ({ id: s.student_id, at })) : [];
  });
  for (const { id, at } of starts) {
    const seen = next.get(id);
    if (seen === undefined || at < seen) next.set(id, at);
  }
  return new Map([...next].map(([id, at]) => [id, new Date(at).toISOString()]));
}

/** Union of the two sources by id, as the whitelisted view, sorted by name (Arabic collation). */
export function toStudentViews(
  rows: readonly TeacherStudentRow[],
  next: ReadonlyMap<string, string>,
): TeacherStudentView[] {
  const byId = new Map<string, TeacherStudentRow>();
  for (const r of rows) byId.set(r.id, r);
  return [...byId.values()]
    .map((r) => ({
      id: r.id,
      code: r.code ?? '',
      name: r.name,
      status: r.status,
      program: r.program,
      level: r.level,
      age: r.age,
      next_lesson_at: next.get(r.id) ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
}
