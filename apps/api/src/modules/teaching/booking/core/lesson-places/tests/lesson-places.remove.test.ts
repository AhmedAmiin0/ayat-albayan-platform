import { describe, expect, it } from 'vitest';
import {
  ADDED,
  ADMIN,
  BODY,
  LESSON,
  LESSON_ROW,
  placesHarness,
} from '@/modules/teaching/booking/core/lesson-places/lesson-places.fakes';

const ASK = { lessonId: LESSON, body: BODY, user: ADMIN };
const QUERY = { studentId: ADDED, action: 'add' } as const;

describe('taking a student off (R-SCH-13)', () => {
  it('tells nobody, asks no clash and no rule on who teaches', async () => {
    const { m, places } = placesHarness();
    expect(await places.remove(ASK)).toEqual({ lessons: 2, family_told: false });
    const write = expect.objectContaining({ action: 'remove', counted: null, messages: [] });
    expect(m.repo.change).toHaveBeenCalledWith(write);
    expect(m.checker.check).not.toHaveBeenCalled();
    expect(m.fit.assertPair).not.toHaveBeenCalled();
    expect(m.sender.kick).not.toHaveBeenCalled();
    expect(m.events.changed).toHaveBeenCalledOnce();
  });
});

describe('what the form shows before it is saved', () => {
  it('the lessons of the second choice, the package left and whether the family is told', async () => {
    const { m, places } = placesHarness();
    expect(await places.preview({ lessonId: LESSON, query: QUERY, user: ADMIN })).toEqual({
      remaining: 2,
      package: { lessons_left: 5, lessons_total: 8 },
      family_told: true,
    });
    expect(m.repo.targets).toHaveBeenCalledWith({
      ...{ lessonId: LESSON, studentId: ADDED },
      ...{ scope: 'remaining', action: 'add' },
    });
  });

  it('no weekly rule still running: only this lesson; no package: null', async () => {
    const { m, places } = placesHarness();
    m.repo.lesson.mockResolvedValue({ ...LESSON_ROW, running: false });
    m.repo.packageOf.mockResolvedValue(null);
    const view = await places.preview({ lessonId: LESSON, query: QUERY, user: ADMIN });
    expect(view).toMatchObject({ remaining: null, package: null });
    expect(m.repo.targets).not.toHaveBeenCalled();
  });

  it('nobody is told when a student is taken off', async () => {
    const { places } = placesHarness();
    const query = { ...QUERY, action: 'remove' } as const;
    const view = await places.preview({ lessonId: LESSON, query, user: ADMIN });
    expect(view.family_told).toBe(false);
  });
});
