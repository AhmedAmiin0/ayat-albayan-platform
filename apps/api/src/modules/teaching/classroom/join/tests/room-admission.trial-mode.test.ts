import type { AcademyMeetingSwitches } from '@ab/schedule';
import { beforeEach, describe, expect, it } from 'vitest';
import { LESSON_ID, OPEN, queries } from '@/modules/teaching/classroom/classroom.fakes';
import { admissionOf, moderation } from '@/modules/teaching/classroom/moderation/moderation.fakes';

// The room's `meet` of a trial follows settings.trial_lessons_platform, not meeting_link_auto.
const LINK = 'https://meet.google.com/abc-defg-hij';
const TRIAL_ON: AcademyMeetingSwitches = { trial_lessons_platform: true, meeting_link_auto: false };
const TRIAL_OFF: AcademyMeetingSwitches = {
  trial_lessons_platform: false,
  meeting_link_auto: true,
};
const staff = {
  lessonId: LESSON_ID,
  role: 'teacher' as const,
  name: 'أبرار',
  principal: { userId: 'u1' },
};
let mod: ReturnType<typeof moderation>;

const meetOf = async (
  lesson: { pkg: string | null; mode: 'static' | 'platform' | null },
  settings: AcademyMeetingSwitches,
) => {
  const trial = lesson.pkg === 'trial';
  mod.roomFlags.mockResolvedValue({ trial, pkg: lesson.pkg, mode: lesson.mode, link: LINK });
  return (await admissionOf({ q: queries(), mod, settings }).admit(staff, OPEN)).meet;
};

beforeEach(() => {
  mod = moderation();
});

describe('RoomAdmission.meet of a trial lesson', () => {
  it('trial switch on, academy off, no teacher mode: meet false (our classroom)', async () => {
    expect(await meetOf({ pkg: 'trial', mode: null }, TRIAL_ON)).toBe(false);
  });

  it('trial switch off, academy on: meet true', async () => {
    expect(await meetOf({ pkg: 'trial', mode: null }, TRIAL_OFF)).toBe(true);
  });

  it('a non-trial lesson ignores the trial switch', async () => {
    expect(await meetOf({ pkg: 'p8', mode: null }, TRIAL_ON)).toBe(true);
    expect(await meetOf({ pkg: null, mode: null }, TRIAL_OFF)).toBe(false);
  });

  it("the teacher's explicit mode wins over both switches", async () => {
    expect(await meetOf({ pkg: 'trial', mode: 'static' }, TRIAL_ON)).toBe(true);
    expect(await meetOf({ pkg: 'trial', mode: 'platform' }, TRIAL_OFF)).toBe(false);
  });
});
