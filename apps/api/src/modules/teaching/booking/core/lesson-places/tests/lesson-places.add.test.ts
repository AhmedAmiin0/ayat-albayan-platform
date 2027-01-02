import { describe, expect, it } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { conflict } from '@/common/http/errors';
import {
  ADDED,
  ADMIN,
  BODY,
  FIRST,
  GUARDIAN,
  LESSON,
  NEXT,
  placesHarness,
  RULE,
  SALES,
  TEACHER,
} from '@/modules/teaching/booking/core/lesson-places/tests/lesson-places.fakes';

const ASK = { lessonId: LESSON, body: BODY, user: ADMIN };
const STAND_IN = '00000000-0000-4000-8000-0000000000c2';
const NOBODY = { leadIds: [], guardianIds: [], studentIds: [], phones: [] };

describe('adding a student to a booked lesson (R-SCH-13)', () => {
  it('writes once with what the screen showed, then tells who listens to lessons', async () => {
    const { m, places } = placesHarness();
    expect(await places.add(ASK)).toEqual({ lessons: 2, family_told: true });
    const { seen } = BODY;
    expect(m.repo.change).toHaveBeenCalledWith(
      expect.objectContaining({
        ...{
          action: 'add',
          scope: 'remaining',
          lesson_id: LESSON,
          student_id: ADDED,
          counted: true,
        },
        ...{ client_request_id: BODY.clientRequestId, actor: ADMIN.id },
        expected: {
          ...{ starts_at: seen.startsAt, ends_at: seen.endsAt, teacher_id: TEACHER, rule_id: RULE },
          ...{ student_ids: seen.studentIds, lessons: 2 },
        },
      }),
    );
    expect(m.events.changed).toHaveBeenCalledWith([LESSON, NEXT]);
    expect(m.alert.toTeachers).toHaveBeenCalledWith({
      ...{ lessonIds: [LESSON, NEXT], studentIds: [ADDED], kind: 'package' },
      change: { id: BODY.clientRequestId, action: 'add', scope: 'remaining' },
    });
  });

  it('only the added family gets the confirmation, for the first lesson in its own clock', async () => {
    const { m, places } = placesHarness();
    await places.add(ASK);
    const message = {
      ...{ guardian_id: GUARDIAN.id, phone_e164: GUARDIAN.phone_e164 },
      template_params: expect.objectContaining({ '1': 'ليان' }),
    };
    expect(m.repo.change).toHaveBeenCalledWith(
      expect.objectContaining({ messages: [expect.objectContaining(message)] }),
    );
  });

  it('the rule of the confirmation is off: nothing is queued and the answer says so', async () => {
    const { m, places } = placesHarness();
    m.policy.isOn.mockResolvedValue(false);
    expect(await places.add(ASK)).toEqual({ lessons: 2, family_told: false });
    expect(m.repo.change).toHaveBeenCalledWith(expect.objectContaining({ messages: [] }));
  });

  it("a clash in the student's own week is refused; the teacher's is nobody's business here", async () => {
    const { m, places } = placesHarness();
    const clash = { kind: 'teacher_busy', startsAt: BODY.seen.startsAt, endsAt: BODY.seen.endsAt };
    m.checker.check.mockResolvedValueOnce([clash]);
    expect(await places.add(ASK)).toMatchObject({ lessons: 2 });
    const busy = { ...clash, kind: 'student_busy', studentId: ADDED };
    m.checker.check.mockResolvedValueOnce([clash, busy]);
    const refused = await answerOfRejection(places.add(ASK));
    expect(refused).toMatchObject({
      status: 409,
      body: { code: 'student_clash', conflicts: [busy] },
    });
    expect(m.repo.change).toHaveBeenCalledOnce();
  });

  it('asks who teaches girls before it writes', async () => {
    const { m, places } = placesHarness();
    m.fit.assertPair.mockRejectedValue(conflict('gender_rule'));
    const refused = await answerOfRejection(places.add(ASK));
    expect(refused).toMatchObject({ status: 409, body: { code: 'gender_rule' } });
    expect(m.fit.assertPair).toHaveBeenCalledWith({ teacherId: TEACHER, studentIds: [ADDED] });
    expect(m.repo.change).not.toHaveBeenCalled();
  });

  it('asks it for every teacher of the lessons ahead: a man stands in for one of them', async () => {
    const { m, places } = placesHarness();
    m.repo.teachersOf.mockResolvedValue([STAND_IN, TEACHER]);
    m.fit.assertPair.mockImplementation(async ({ teacherId }) => {
      if (teacherId === STAND_IN) throw conflict('gender_rule');
    });
    const refused = await answerOfRejection(places.add(ASK));
    expect(refused).toMatchObject({ status: 409, body: { code: 'gender_rule' } });
    expect(m.repo.teachersOf).toHaveBeenCalledWith([NEXT]);
    expect(m.repo.change).not.toHaveBeenCalled();
  });

  it('this lesson only: its own teacher is asked once, and no other is read', async () => {
    const { m, places } = placesHarness();
    m.repo.targets.mockResolvedValue([
      { lesson_id: LESSON, starts_at: BODY.seen.startsAt, ends_at: BODY.seen.endsAt },
    ]);
    await places.add({ ...ASK, body: { ...BODY, scope: 'one' } });
    expect(m.repo.teachersOf).not.toHaveBeenCalled();
    expect(m.fit.assertPair).toHaveBeenCalledOnce();
  });

  it('an assistant only for a family they may see', async () => {
    const { m, places } = placesHarness();
    m.scope.of.mockResolvedValue(NOBODY);
    const hers = { ...ASK, user: SALES };
    expect(await answerOfRejection(places.add(hers))).toMatchObject({
      status: 403,
      body: { code: 'not_your_student' },
    });
    m.scope.of.mockResolvedValue({ ...NOBODY, studentIds: [ADDED] });
    // The lesson is another family's alone: it does not exist for this assistant.
    expect(await answerOfRejection(places.add(hers))).toMatchObject({
      status: 404,
      body: { code: 'lesson_not_found' },
    });
    expect(m.repo.change).not.toHaveBeenCalled();
    m.scope.of.mockResolvedValue({ ...NOBODY, studentIds: [ADDED, FIRST] });
    expect(await places.add(hers)).toMatchObject({ lessons: 2 });
    expect(await places.add(ASK)).toMatchObject({ lessons: 2 });
  });

  it('a student who does not exist is 404', async () => {
    const { m, places } = placesHarness();
    m.booking.students.mockResolvedValue([]);
    expect(await answerOfRejection(places.add(ASK))).toMatchObject({
      status: 404,
      body: { code: 'student_not_found' },
    });
  });
});
