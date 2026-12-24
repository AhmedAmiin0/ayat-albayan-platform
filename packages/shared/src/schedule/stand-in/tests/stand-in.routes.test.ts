import { routePath } from '@ab/core';
import { describe, expect, it } from 'vitest';
import { aLeaveLesson } from '../../../testing';
import { standInRoutes as routes, touchedLessonsRoute } from '..';

const ID = 'e1111111-1111-4111-8111-111111111111';
const NOW = '2027-01-10T08:00:00.000Z';
const teacher = { id: ID, name: 'محمود علي' };

describe('standInRoutes (docs/81 §5)', () => {
  it('hangs on the lessons and needs the right to change them', () => {
    const lines = Object.values(routes).map((r) => `${r.method} ${r.path} ${r.permissions}`);
    expect(lines).toEqual([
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

  it('takes a leave id only for «as usual»', () => {
    expect(routes.keep.body.safeParse({ time_off_id: ID }).success).toBe(true);
    expect(routes.keep.body.safeParse({}).success).toBe(false);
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

describe('touchedLessonsRoute: read before a day off is saved', () => {
  const query = (from: string, to: string) => touchedLessonsRoute.query.safeParse({ from, to });

  it("needs today's right on a teacher's days off", () => {
    expect(touchedLessonsRoute.permissions).toEqual(['availability.read']);
    expect(routePath(touchedLessonsRoute, { id: ID })).toBe(`/teachers/${ID}/time-off/touched`);
  });

  it('asks for a span that ends after it starts, whatever the offsets', () => {
    expect(query('2027-01-17T00:00:00+03:00', '2027-01-18T00:00:00+03:00').success).toBe(true);
    expect(query('2027-01-17T00:00:00Z', '2027-01-17T00:00:00Z').success).toBe(false);
    expect(query('2027-01-17T00:00:00Z', '2027-01-17T02:00:00+03:00').success).toBe(false);
    expect(query('17/01/2027', '2027-01-18T00:00:00Z').success).toBe(false);
  });
});
