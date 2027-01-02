import { describe, expect, it } from 'vitest';
import type { LessonView } from '../../..';
import { lessonPlaceRoutes as routes, mayAddStudent, mayRemoveStudent, placeSeen } from '..';

const ID = '00000000-0000-4000-8000-000000000001';
const OTHER = '00000000-0000-4000-8000-000000000002';
const AT = '2026-10-06T15:30:00.000Z';
const END = '2026-10-06T16:15:00.000Z';
const NOW = new Date('2026-10-01T00:00:00.000Z');
const SEEN = {
  ...{ startsAt: AT, endsAt: END, teacherId: ID, ruleId: null },
  ...{ studentIds: [ID], lessons: 1 },
};
const ASK = { studentId: OTHER, scope: 'one', seen: SEEN, clientRequestId: ID };

type Placed = Parameters<typeof mayAddStudent>[0];
const student = (id: string, report: LessonView['students'][number]['report'] = null) =>
  ({ id, attendance: null, report }) as LessonView['students'][number];
const lesson = (over: Partial<Placed> = {}): Placed => ({
  ...{ starts_at: AT, ends_at: END, status: 'scheduled', rule_id: ID },
  ...{ teacher: { id: ID } },
  ...{ students: [student(ID)], ...over },
});

describe('lessonPlaceRoutes (R-SCH-13)', () => {
  it.each([
    ['students', 'GET /lessons/:id/students'],
    ['preview', 'GET /lessons/:id/student-places'],
    ['add', 'POST /lessons/:id/students'],
    ['remove', 'POST /lessons/:id/students/remove'],
  ] as const)('%s keeps %s, let in by the right to book', (key, wire) => {
    const route = routes[key];
    expect(`${route.method} ${route.path}`).toBe(wire);
    expect(route.permissions).toEqual(['booking.write']);
  });

  it('never guesses the money: a place without the choice is refused', () => {
    const { body } = routes.add;
    expect(body.parse({ ...ASK, counted: false })).toMatchObject({ counted: false });
    expect(body.safeParse(ASK).success).toBe(false);
  });

  it('needs what the screen showed and the request id', () => {
    const { body } = routes.remove;
    expect(body.parse(ASK)).toEqual(ASK);
    expect(body.safeParse({ ...ASK, seen: undefined }).success).toBe(false);
    expect(body.safeParse({ ...ASK, clientRequestId: undefined }).success).toBe(false);
    expect(body.safeParse({ ...ASK, seen: { ...SEEN, lessons: -1 } }).success).toBe(false);
  });

  it('a student on the weekly rule alone may leave it from a lesson that does not hold them', () => {
    const rest = { ...ASK, scope: 'remaining', seen: { ...SEEN, lessons: 0 } };
    expect(routes.remove.body.safeParse(rest).success).toBe(true);
  });
});

describe('placeSeen', () => {
  it('sends back the lesson as the screen showed it', () => {
    expect(placeSeen(lesson(), 3)).toEqual({ ...SEEN, ruleId: ID, lessons: 3 });
  });
});

describe('mayAddStudent and mayRemoveStudent', () => {
  it('an open lesson ahead takes another student', () => {
    expect(mayAddStudent(lesson(), NOW)).toBe(true);
    expect(mayAddStudent(lesson({ status: 'confirmed' }), NOW)).toBe(true);
  });

  it.each([
    ['begun', { starts_at: NOW.toISOString() }],
    ['held', { status: 'completed' }],
    ['cancelled', { status: 'cancelled_by_admin' }],
    ['a trial', { trial: true }],
    ['a make-up', { makeup: true }],
    ['instant', { instant: true }],
    ['with a report', { students: [student(ID, { id: ID, status: 'draft' })] }],
  ] as const)('not when the lesson is %s', (_name, over) => {
    const two = { students: [student(ID), student(OTHER)], ...over } as Partial<Placed>;
    expect(mayAddStudent(lesson(over as Partial<Placed>), NOW)).toBe(false);
    expect(mayRemoveStudent(lesson(two), NOW)).toBe(false);
  });

  it('the last student is a cancellation, not a place to take off', () => {
    expect(mayRemoveStudent(lesson(), NOW)).toBe(false);
    expect(mayRemoveStudent(lesson({ students: [student(ID), student(OTHER)] }), NOW)).toBe(true);
  });

  it('one student on the lesson and another on its weekly rule alone: that one may leave', () => {
    expect(mayRemoveStudent(lesson(), NOW, 1)).toBe(true);
    expect(mayRemoveStudent(lesson({ status: 'completed' }), NOW, 1)).toBe(false);
  });
});
