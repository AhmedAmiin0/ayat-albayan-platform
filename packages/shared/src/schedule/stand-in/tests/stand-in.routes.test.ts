import { routePath } from '@ab/core';
import { lessonViewSchema } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { aLeaveLesson, routeLines } from '../../../testing';
import { coverRowSchema, standInRoutes as routes, touchedLessonsRoute } from '..';

const ID = 'e1111111-1111-4111-8111-111111111111';
const NOW = '2027-01-10T08:00:00.000Z';
const teacher = { id: ID, name: 'محمود علي' };

describe('standInRoutes (docs/83 §5)', () => {
  it('hangs on the lessons and needs the right to change them', () => {
    expect(routeLines(routes)).toEqual([
      'GET /lessons/in-leave lessons.write',
      'GET /lessons/in-leave/:timeOffId lessons.write',
      'GET /lessons/:id/stand-ins lessons.write',
      'POST /lessons/:id/keep-in-leave lessons.write',
    ]);
    expect(routePath(routes.rows, { timeOffId: ID })).toBe(`/lessons/in-leave/${ID}`);
  });

  it('lists the leaves with open lessons and never why somebody is away', () => {
    const leave = {
      time_off_id: ID,
      teacher,
      starts_at: '2027-01-16T21:00:00.000Z',
      ends_at: '2027-01-19T21:00:00.000Z',
      left: 5,
      next: '2027-01-17T15:00:00.000Z',
    };
    const answer = { server_now: NOW, left: 5, leaves: [{ ...leave, reason: 'سفر' }] };
    expect(routes.leaves.response.parse(answer)).toEqual({ ...answer, leaves: [leave] });
  });

  it('gives the zone the days of a leave are written in, when the server knows it', () => {
    const at = '2027-01-16T21:00:00.000Z';
    const span = { starts_at: at, ends_at: '2027-01-19T21:00:00.000Z', left: 1, next: at };
    const leave = { time_off_id: ID, teacher: { ...teacher, tz: 'Africa/Cairo' }, ...span };
    const parsed = routes.leaves.response.parse({ server_now: NOW, left: 1, leaves: [leave] });
    expect(parsed.leaves[0]?.teacher.tz).toBe('Africa/Cairo');
  });

  it('«as usual» needs the leave, and takes the hour the sender saw', () => {
    const seen = { time_off_id: ID, expected_starts_at: NOW };
    expect(routes.keep.body.parse(seen)).toEqual(seen);
    expect(routes.keep.body.safeParse({ time_off_id: ID }).success).toBe(true);
    expect(routes.keep.body.safeParse({}).success).toBe(false);
    expect(routes.keep.body.safeParse({ ...seen, expected_starts_at: 'monday' }).success).toBe(
      false,
    );
  });
});

describe('coverListSchema: the rows that need another teacher', () => {
  const parse = (rows: unknown[]) =>
    routes.rows.response.safeParse({ server_now: NOW, left: rows.length, next: null, rows });

  it('reads one lesson, a group and a whole course', () => {
    const rows = [
      aLeaveLesson().build(),
      aLeaveLesson().group(3).nobodyFits().build(),
      aLeaveLesson().course().build(),
    ];
    expect(parse(rows).data?.rows).toEqual(rows);
    expect(rows.map((row) => row.students.length)).toEqual([1, 3, 1]);
  });

  it('names somebody to teach: its students, or the group they are in', () => {
    const row = { ...aLeaveLesson().build(), students: [] };
    expect(parse([row]).success).toBe(false);
    const group = { id: ID, name: 'حلقة الفجر' };
    expect(parse([{ ...row, group, way: 'group' }]).success).toBe(true);
  });

  it('knows every way a source may ask for a teacher, and no other', () => {
    const way = (value: string) => parse([{ ...aLeaveLesson().build(), way: value }]).success;
    expect(['course', 'rule', 'lesson', 'group'].map(way)).toEqual([true, true, true, true]);
    expect(way('leave')).toBe(false);
  });

  it('drops a phone or a leave reason that slips into a row', () => {
    const [row] = parse([{ ...aLeaveLesson().build(), phone: '+966500000101', reason: 'x' }]).data
      ?.rows ?? [undefined];
    expect(row).toEqual(aLeaveLesson().build());
  });
});

describe('a row and its teachers', () => {
  it('carries the whole lesson, as the move sheet reads it, and the time the family asked for', () => {
    const row = aLeaveLesson().asked('2027-01-19T14:00:00.000Z').build();
    const parsed = coverRowSchema.parse(row);
    expect(lessonViewSchema.parse(parsed.lesson)).toEqual(row.lesson);
    expect(parsed.asked_time).toBe('2027-01-19T14:00:00.000Z');
    expect(coverRowSchema.parse(aLeaveLesson().build()).asked_time).toBeNull();
    const { asked_time: _, ...silent } = row;
    expect(coverRowSchema.safeParse(silent).success).toBe(false);
  });

  it('marks the regular teacher and counts the lessons of the day and the week', () => {
    const { proposed } = aLeaveLesson().propose({ is_regular: true }).build();
    const counts = { lessons_that_day: 1, lessons_that_week: 6, over_max: false };
    const { students, teacher_has_login } = aLeaveLesson().build();
    const answer = {
      ...{ server_now: NOW, students, teacher_has_login },
      items: [{ ...proposed, ...counts }],
    };
    expect(routes.teachers.response.parse(answer)).toEqual(answer);
    const short = { ...answer, items: [{ ...proposed, ...counts, lessons_that_week: undefined }] };
    expect(routes.teachers.response.safeParse(short).success).toBe(false);
  });
});

describe('touchedLessonsRoute: read before a day off is saved', () => {
  const query = (from: string, to: string) => touchedLessonsRoute.query.safeParse({ from, to });

  it("needs today's right on a teacher's days off", () => {
    expect(touchedLessonsRoute.permissions).toEqual(['availability.read']);
    expect(routePath(touchedLessonsRoute, { id: ID })).toBe(`/teachers/${ID}/time-off/touched`);
  });

  it('counts what the rules will still make and what a stand-in already holds', () => {
    const answer = { server_now: NOW, lessons: [], later: 2, stand_ins: 1 };
    expect(touchedLessonsRoute.response.parse(answer)).toEqual(answer);
    const { stand_ins: _, ...short } = answer;
    expect(touchedLessonsRoute.response.safeParse(short).success).toBe(false);
  });

  it('asks for a span that ends after it starts, whatever the offsets', () => {
    expect(query('2027-01-17T00:00:00+03:00', '2027-01-18T00:00:00+03:00').success).toBe(true);
    expect(query('2027-01-17T00:00:00Z', '2027-01-17T00:00:00Z').success).toBe(false);
    expect(query('2027-01-17T00:00:00Z', '2027-01-17T02:00:00+03:00').success).toBe(false);
    expect(query('17/01/2027', '2027-01-18T00:00:00Z').success).toBe(false);
  });

  it('says that the hour of a row has come, for only cancel and as usual are left then', () => {
    expect(coverRowSchema.parse(aLeaveLesson().started().build()).started).toBe(true);
    expect(coverRowSchema.parse(aLeaveLesson().build()).started).toBe(false);
  });
});
