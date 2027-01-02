import { describe, expect, it } from 'vitest';
import {
  ADMIN,
  BODY,
  LESSON,
  LESSON_ROW,
  NEXT,
  placesHarness,
} from '@/modules/teaching/booking/core/lesson-places/tests/lesson-places.fakes';

const ASK = { lessonId: LESSON, body: BODY, user: ADMIN };
const ROOM = 'abc-defg-hij';
type Mocks = ReturnType<typeof placesHarness>['m'];
const fixedLink = (m: Mocks) =>
  m.repo.lesson.mockResolvedValue({
    ...LESSON_ROW,
    meeting_link: `https://meet.google.com/${ROOM}`,
  });
const written = (m: Mocks) => JSON.stringify(m.repo.change.mock.calls);

describe('who hears of a student added to a booked lesson (R-SCH-13)', () => {
  it('the confirmation carries the fixed link of a teacher who uses one', async () => {
    const { m, places } = placesHarness();
    fixedLink(m);
    await places.add(ASK);
    expect(written(m)).toContain(ROOM);
  });

  it('never a fixed link when the lesson is in our classroom', async () => {
    const { m, places } = placesHarness();
    fixedLink(m);
    m.booking.teacher.mockResolvedValue({
      ...(await m.booking.teacher()),
      meeting_mode: 'platform',
    });
    expect(await places.add(ASK)).toMatchObject({ family_told: true });
    expect(written(m)).not.toContain(ROOM);
  });

  it('the same request sent again tells the teacher nothing more', async () => {
    const { m, places } = placesHarness();
    m.repo.change.mockResolvedValue({ lessons: [LESSON, NEXT], replayed: true });
    expect(await places.add(ASK)).toMatchObject({ lessons: 2 });
    expect(m.events.changed).toHaveBeenCalledWith([LESSON, NEXT]);
    expect(m.alert.toTeachers).not.toHaveBeenCalled();
  });
});
