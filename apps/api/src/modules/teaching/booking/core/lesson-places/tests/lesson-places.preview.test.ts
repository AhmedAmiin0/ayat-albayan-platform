import { describe, expect, it } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import {
  ADDED,
  ADMIN,
  FIRST,
  LESSON,
  LESSON_ROW,
  NEXT,
  placesHarness,
  SALES,
} from '@/modules/teaching/booking/core/lesson-places/tests/lesson-places.fakes';

const ADD = { studentId: ADDED, action: 'add' } as const;
const LEAVE = { studentId: ADDED, action: 'remove' } as const;
const ASK = { lessonId: LESSON, user: ADMIN };
const NONE = { one: false, remaining: false };

describe('what the form shows before it is saved (R-SCH-13)', () => {
  it('the second choice, the package against the lessons booked, and whether the family is told', async () => {
    const { m, previews } = placesHarness();
    // Of the three booked lessons one is among those the second choice covers.
    m.facts.booked.mockResolvedValue([{ id: 'x' }, { id: 'y' }, { id: NEXT }]);
    expect(await previews.preview({ ...ASK, query: ADD })).toEqual({
      ...{ remaining: 2, owner: false, has_files: NONE, family_told: true },
      package: {
        ...{ lessons_left: 5, lessons_total: 8, starts_on: '2027-01-01', early: false },
        booked: { one: 3, remaining: 2 },
      },
    });
    const ask = { lessonId: LESSON, studentId: ADDED, scope: 'remaining', action: 'add' };
    expect(m.repo.targets).toHaveBeenCalledWith(ask);
  });

  it("a lesson before the package's first day, on the student's clock, will not count", async () => {
    const { m, previews } = placesHarness();
    const held = { lessons_left: 5, lessons_total: 8, starts_on: '2027-02-02' };
    m.facts.packageOf.mockResolvedValue(held);
    const early = async () => (await previews.preview({ ...ASK, query: ADD })).package?.early;
    expect(await early()).toBe(true);
    // 1 February 14:00 UTC is the 2nd in Auckland.
    m.facts.tzOf.mockResolvedValue('Pacific/Auckland');
    expect(await early()).toBe(false);
  });

  it('files of a later lesson concern the second choice alone', async () => {
    const { m, previews } = placesHarness();
    m.facts.withFiles.mockResolvedValue([NEXT]);
    const view = await previews.preview({ ...ASK, query: ADD });
    expect(view.has_files).toEqual({ one: false, remaining: true });
  });

  it('no weekly rule still running: only this lesson; no package: null', async () => {
    const { m, previews } = placesHarness();
    m.repo.lesson.mockResolvedValue({ ...LESSON_ROW, running: false });
    m.facts.packageOf.mockResolvedValue(null);
    const view = await previews.preview({ ...ASK, query: ADD });
    expect(view).toMatchObject({ remaining: null, package: null });
    expect(m.repo.targets).not.toHaveBeenCalled();
  });

  it('a student who leaves: nobody is told, no money and no files are read', async () => {
    const { m, previews } = placesHarness();
    const view = await previews.preview({ ...ASK, query: LEAVE });
    expect(view).toEqual({
      ...{ remaining: 2, owner: false, package: null, has_files: NONE, family_told: false },
    });
    expect(m.facts.packageOf).not.toHaveBeenCalled();
  });

  it('the student whose package the rule carries leaves this lesson only', async () => {
    const { previews } = placesHarness();
    const view = await previews.preview({ ...ASK, query: { ...LEAVE, studentId: FIRST } });
    expect(view).toMatchObject({ remaining: null, owner: true });
  });

  it('a paused rule takes nobody in, and lets a student leave', async () => {
    const { m, previews } = placesHarness();
    m.repo.lesson.mockResolvedValue({ ...LESSON_ROW, running: false, paused: true });
    expect((await previews.preview({ ...ASK, query: ADD })).remaining).toBeNull();
    expect((await previews.preview({ ...ASK, query: LEAVE })).remaining).toBe(2);
  });

  it('an assistant reads nothing of a lesson none of their own students is on', async () => {
    const { m, previews } = placesHarness();
    const own = { leadIds: [], guardianIds: [], phones: [] };
    m.scope.of.mockResolvedValue({ ...own, studentIds: [ADDED] });
    const unknown = { status: 404, body: { code: 'lesson_not_found' } };
    const asked = previews.preview({ ...ASK, user: SALES, query: ADD });
    expect(await answerOfRejection(asked)).toMatchObject(unknown);
    expect(await answerOfRejection(previews.students(LESSON, SALES))).toMatchObject(unknown);
    expect(m.repo.students).not.toHaveBeenCalled();
    m.scope.of.mockResolvedValue({ ...own, studentIds: [FIRST] });
    expect(await previews.students(LESSON, SALES)).toEqual({ students: [] });
  });
});
