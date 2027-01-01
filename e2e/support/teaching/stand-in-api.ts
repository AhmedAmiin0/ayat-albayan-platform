import type { CoverList, LeavesWithLessons, StandInTeachers, TouchedLessons } from '@ab/shared';
import type { StudentAttendanceTable } from '@ab/shared';
import type { LessonView } from '@ab/schedule';
import { expect, type APIRequestContext } from '@playwright/test';
import { addDays, riyadh, withSql } from '../core/schedule';
import { API, call, type Reply } from '../sales/assistant-api';
import type { LeaveScene } from './leave-lessons';
import { seatRule } from './seat-lessons';

// The reads of a stand-in as the office asks them, for stand-in-reads.api.spec.ts.

const awayOn = ({ sunday }: Pick<LeaveScene, 'sunday'>) => ({
  starts_at: riyadh(sunday, '01:00').toISOString(),
  ends_at: riyadh(addDays(sunday, 1), '01:00').toISOString(),
});

/** The days of the scene's leave, as the form of days off sends them. */
const daysOf = (scene: Pick<LeaveScene, 'sunday'>) => {
  const { starts_at: from, ends_at: to } = awayOn(scene);
  return new URLSearchParams({ from, to }).toString();
};

/** The month in Riyadh of a lesson that letItPass moved. */
const monthPassed = () => new Date(Date.now() + 3_600_000).toISOString().slice(0, 7);

export function standInApi(request: APIRequestContext, token: string) {
  const read = async <T>(path: string): Promise<T> => {
    const { status, body } = await call<T>(request, { token, method: 'GET', path });
    expect(status, `${path} ${JSON.stringify(body)}`).toBe(200);
    return body;
  };
  return {
    touched: (scene: LeaveScene) =>
      read<TouchedLessons>(`/teachers/${scene.teacherId}/time-off/touched?${daysOf(scene)}`),
    leaves: () => read<LeavesWithLessons>('/lessons/in-leave'),
    rows: (timeOffId: string) => read<CoverList>(`/lessons/in-leave/${timeOffId}`),
    standIns: async (lessonId: string) =>
      (await read<StandInTeachers>(`/lessons/${lessonId}/stand-ins`)).items.map(({ id }) => id),
    named: async (studentId: string) =>
      (await read<{ id: string }[]>(`/students/teacher-options?studentId=${studentId}`)).map(
        ({ id }) => id,
      ),
    lessons: (scene: LeaveScene) => read<LessonView[]>(`/lessons?${daysOf(scene)}`),
    attendance: (studentId: string) =>
      read<StudentAttendanceTable>(
        `/students/${studentId}/attendance?${new URLSearchParams({ month: monthPassed(), with: 'given_to_stand_in' })}`,
      ),
    lessonsCsv: async (days: { from: string; to: string }) => {
      const query = new URLSearchParams(days).toString();
      const res = await request.get(`${API}/exports/lessons.csv?${query}`, {
        headers: { authorization: `Bearer ${token}` },
      });
      expect(res.status()).toBe(200);
      return res.text();
    },
    away: async (scene: LeaveScene) => {
      const path = `/teachers/${scene.teacherId}/time-off`;
      const saved = await call(request, { token, method: 'POST', path, body: awayOn(scene) });
      expect(saved.status, JSON.stringify(saved.body)).toBe(201);
    },
    give: (lessonId: string, body: object): Promise<Reply<{ code?: string }>> =>
      call(request, { token, method: 'POST', path: `/lessons/${lessonId}/reschedule`, body }),
  };
}

export const studentOf = (lessonId: string): Promise<string> =>
  withSql(async (sql) => {
    const [row] = await sql<{ id: string }[]>`select student_id as id
      from public.lesson_students where lesson_id = ${lessonId}`;
    if (!row) throw new Error('the lesson has no student');
    return row.id;
  });

/** A group of the stand-in each Sunday at 17:00, the hour of the lesson that is kept. */
export const groupAtFive = ({ standIn, sunday }: LeaveScene): Promise<string> =>
  withSql((sql) =>
    sql.begin(async (tx) => {
      const rule = { teacher: standIn.id, byday: [0], startsOn: addDays(sunday, -14) };
      return (await seatRule(tx, rule)).id;
    }),
  );

/** Writes one lesson of the group a week later: from then on its lessons alone hold its hours. */
export const writeGroupLesson = ({ standIn, sunday }: LeaveScene, rule: string): Promise<unknown> =>
  withSql((sql) => {
    const day = addDays(sunday, 7);
    return sql`insert into public.lessons (rule_id, teacher_id, starts_at, ends_at)
      values (${rule}, ${standIn.id}, ${riyadh(day, '17:00')}, ${riyadh(day, '17:45')})`;
  });

/** Both rows of the lesson that was given away now lie an hour in the past. */
export const letItPass = (lessonId: string): Promise<unknown> =>
  withSql(
    (sql) => sql`update public.lessons
      set starts_at = now() - interval '2 hours', ends_at = now() - interval '75 minutes'
      where id = ${lessonId} or rescheduled_from_id = ${lessonId}`,
  );
