import { describe, expect, it } from 'vitest';
import {
  ADMIN,
  BODY,
  LESSON,
  LESSON_ROW,
  placesHarness,
} from '@/modules/teaching/booking/core/lesson-places/tests/lesson-places.fakes';

// A trial follows trial_lessons_platform, every other lesson meeting_link_auto; a teacher's own
// meeting_mode wins over both. In our classroom the confirmation names no fixed link.
const ASK = { lessonId: LESSON, body: BODY, user: ADMIN };
const ROOM = 'abc-defg-hij';
const TRIAL_ON = { meeting_link_auto: false, trial_lessons_platform: true };
const TRIAL_OFF = { meeting_link_auto: true, trial_lessons_platform: false };
type Switches = typeof TRIAL_ON;

async function sent(pkg: string | null, switches: Switches, mode: string | null = null) {
  const { m, places } = placesHarness();
  const link = `https://meet.google.com/${ROOM}`;
  m.repo.lesson.mockResolvedValue({ ...LESSON_ROW, meeting_link: link, package: pkg });
  m.booking.teacher.mockResolvedValue({ id: 't1', tz: 'Asia/Riyadh', meeting_mode: mode });
  m.settings.read.mockResolvedValue(switches);
  await places.add(ASK);
  return JSON.stringify(m.repo.change.mock.calls);
}

describe('a student added to a trial lesson (R-SCH-13)', () => {
  it('trial switch on, academy default off: our classroom, so no fixed link', async () => {
    expect(await sent('trial', TRIAL_ON)).not.toContain(ROOM);
  });

  it('trial switch off, academy default on: the trial keeps its Meet link', async () => {
    expect(await sent('trial', TRIAL_OFF)).toContain(ROOM);
  });

  it('a lesson of a package ignores the trial switch and follows meeting_link_auto', async () => {
    expect(await sent('8', TRIAL_ON)).toContain(ROOM);
    expect(await sent(null, TRIAL_OFF)).not.toContain(ROOM);
  });

  it("the teacher's own mode wins over the trial switch", async () => {
    expect(await sent('trial', TRIAL_ON, 'static')).toContain(ROOM);
    expect(await sent('trial', TRIAL_OFF, 'platform')).not.toContain(ROOM);
  });
});
