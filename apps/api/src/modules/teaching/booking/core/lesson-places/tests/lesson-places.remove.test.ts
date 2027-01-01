import { describe, expect, it } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import {
  ADDED,
  ADMIN,
  BODY,
  LESSON,
  NEXT,
  placesHarness,
  SALES,
} from '@/modules/teaching/booking/core/lesson-places/tests/lesson-places.fakes';

const ASK = { lessonId: LESSON, body: BODY, user: ADMIN };

describe('taking a student off (R-SCH-13)', () => {
  it('tells nobody, asks no clash and no rule on who teaches', async () => {
    const { m, places } = placesHarness();
    expect(await places.remove(ASK)).toEqual({ lessons: 2, family_told: false });
    const write = expect.objectContaining({ action: 'remove', counted: null, messages: [] });
    expect(m.repo.change).toHaveBeenCalledWith(write);
    expect(m.checker.check).not.toHaveBeenCalled();
    expect(m.fit.assertPair).not.toHaveBeenCalled();
    expect(m.repo.change).toHaveBeenCalledWith(expect.objectContaining({ messages: [] }));
    expect(m.events.changed).toHaveBeenCalledOnce();
  });

  it('the teacher hears who left, with what the office chose; a replay tells nobody again', async () => {
    const { m, places } = placesHarness();
    await places.remove(ASK);
    expect(m.alert.toTeachers).toHaveBeenCalledWith({
      ...{ lessonIds: [LESSON, NEXT], studentIds: [ADDED], kind: 'package' },
      change: { id: BODY.clientRequestId, action: 'remove', scope: 'remaining' },
    });
    m.repo.change.mockResolvedValue({ lessons: [LESSON], replayed: true });
    await places.remove(ASK);
    expect(m.alert.toTeachers).toHaveBeenCalledOnce();
  });

  it('the room hears who left; an add says nothing of it', async () => {
    const { m, places } = placesHarness();
    await places.add(ASK);
    expect(m.events.studentLeft).not.toHaveBeenCalled();
    await places.remove(ASK);
    const left = { firstLessonId: LESSON, studentId: ADDED };
    expect(m.events.studentLeft).toHaveBeenCalledWith(left);
  });

  it('an assistant never takes a student off a lesson none of their own is on', async () => {
    const { m, places } = placesHarness();
    m.scope.of.mockResolvedValue({ leadIds: [], guardianIds: [], studentIds: [ADDED], phones: [] });
    expect(await answerOfRejection(places.remove({ ...ASK, user: SALES }))).toMatchObject({
      status: 404,
      body: { code: 'lesson_not_found' },
    });
    expect(m.repo.change).not.toHaveBeenCalled();
  });
});
