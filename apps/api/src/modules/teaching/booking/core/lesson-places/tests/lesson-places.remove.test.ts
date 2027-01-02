import { describe, expect, it } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import {
  ADDED,
  ADMIN,
  BODY,
  FIRST,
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

  describe('an assistant whose only student on the lesson was the one taken off', () => {
    const own = { leadIds: [], guardianIds: [], studentIds: [ADDED], phones: [] };
    const ask = { ...ASK, user: SALES };

    it('the same request again is done, and tells nobody twice', async () => {
      const { m, places } = placesHarness();
      m.scope.of.mockResolvedValue(own);
      m.repo.removedBefore.mockResolvedValue(true);
      m.repo.change.mockResolvedValue({ lessons: [LESSON, NEXT], replayed: true });
      expect(await places.remove(ask)).toEqual({ lessons: 2, family_told: false });
      expect(m.repo.removedBefore).toHaveBeenCalledWith(ask);
      expect(m.alert.toTeachers).not.toHaveBeenCalled();
    });

    it("another family's student stays refused, and the request is not even looked up", async () => {
      const { m, places } = placesHarness();
      m.scope.of.mockResolvedValue({ ...own, studentIds: [FIRST] });
      m.repo.removedBefore.mockResolvedValue(true);
      expect(await answerOfRejection(places.remove(ask))).toMatchObject({ status: 403 });
      expect(m.repo.removedBefore).not.toHaveBeenCalled();
      expect(m.repo.change).not.toHaveBeenCalled();
    });
  });

  it('the office is never asked whether it removed the student before', async () => {
    const { m, places } = placesHarness();
    await places.remove(ASK);
    expect(m.repo.removedBefore).not.toHaveBeenCalled();
  });
});
