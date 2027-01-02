import { describe, expect, it } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PlaceFactsRepo } from '@/modules/teaching/booking/core/lesson-places/lesson-places.facts.repo';
import { LessonPlacesRepo } from '@/modules/teaching/booking/core/lesson-places/lesson-places.repo';
import {
  ADDED,
  LESSON,
  NEXT,
} from '@/modules/teaching/booking/core/lesson-places/tests/lesson-places.fakes';

const NOT_FOUND = { status: 404, body: { code: 'lesson_not_found' } };
const repoOf = (data: object | null) => new LessonPlacesRepo(fakeDb({ lessons: [{ data }] }).db);

describe('LessonPlacesRepo reads of a lesson without a weekly rule', () => {
  it('nobody owns it, and it neither runs nor is paused', async () => {
    const row = { id: LESSON, rule: null, lesson_students: [] };
    expect(await repoOf(row).lesson(LESSON)).toEqual({
      ...{ id: LESSON, running: false, paused: false, owner_id: null, student_ids: [] },
      package: null,
    });
  });

  it('a running rule without a package has no owner either', async () => {
    const row = { id: LESSON, rule: { status: 'active', sub: null }, lesson_students: [] };
    expect(await repoOf(row).lesson(LESSON)).toMatchObject({ running: true, owner_id: null });
  });

  it('only those on the lesson; a student whose row cannot be read has an empty name', async () => {
    const place = { student_id: 's1', counted: true, student: null };
    const row = { lesson_students: [place], rule: null };
    expect(await repoOf(row).students(LESSON)).toEqual([
      { id: 's1', name: '', code: null, counted: true, on_lesson: true },
    ]);
  });

  it('an unknown lesson is 404 in both reads', async () => {
    expect(await answerOfRejection(repoOf(null).lesson(LESSON))).toMatchObject(NOT_FOUND);
    expect(await answerOfRejection(repoOf(null).students(LESSON))).toMatchObject(NOT_FOUND);
  });
});

describe('LessonPlacesRepo.targets', () => {
  it('asks the database which lessons the choice touches', async () => {
    const found = [{ lesson_id: NEXT }];
    const t = fakeDb({ 'rpc:lesson_place_targets': [{ data: found }] });
    const ask = { lessonId: LESSON, studentId: ADDED, scope: 'remaining', action: 'add' } as const;
    expect(await new LessonPlacesRepo(t.db).targets(ask)).toEqual(found);
    expect(t.argsOf('rpc:lesson_place_targets', 'rpc')).toEqual([
      { p_lesson: LESSON, p_student: ADDED, p_scope: 'remaining', p_action: 'add' },
    ]);
  });
});

describe('PlaceFactsRepo', () => {
  it("the student's own clock", async () => {
    const t = fakeDb({ students: [{ data: { tz: 'Asia/Muscat' } }] });
    expect(await new PlaceFactsRepo(t.db).tzOf(ADDED)).toBe('Asia/Muscat');
    expect(t.argsOf('students', 'eq')).toEqual(['id', ADDED]);
  });

  it('a package whose balance says nothing has nothing left', async () => {
    const current = { id: 'p1', status: 'active', cancel_kind: null, starts_on: '2027-01-10' };
    const { db } = fakeDb({
      subscriptions: [{ data: [current] }],
      v_subscription_balance: [{ data: { remaining: null, lessons_total: null } }],
    });
    expect(await new PlaceFactsRepo(db).packageOf(ADDED)).toEqual({
      ...{ lessons_left: 0, lessons_total: 0, starts_on: '2027-01-10' },
    });
  });

  it('a lesson without a weekly rule counts as booked too', async () => {
    const lesson = { id: LESSON, starts_at: '2027-02-10T10:00:00Z', rule: null };
    const { db } = fakeDb({ lesson_students: [{ data: [{ lesson }] }] });
    const from = { day: '2027-02-10', tz: 'Asia/Riyadh' };
    expect(await new PlaceFactsRepo(db).booked(ADDED, from)).toHaveLength(1);
  });
});
