import type { AcademyMeetingSwitches } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { familyTarget } from '@/modules/teaching/lesson-links/family/family-target';
import type { FamilyLesson } from '@/modules/teaching/lesson-links/family/family-target.types';

// A trial lesson follows settings.trial_lessons_platform, any other settings.meeting_link_auto;
// the teacher's own meeting_mode wins over both.

const MEET = 'https://meet.google.com/abc-defg-hij';
const TRIAL_ON = { meeting_link_auto: false, trial_lessons_platform: true };
const TRIAL_OFF = { meeting_link_auto: true, trial_lessons_platform: false };

const lesson = (over: Partial<FamilyLesson> = {}): FamilyLesson => ({
  starts_at: '2026-12-17T16:00:00.000Z',
  ends_at: '2026-12-17T16:30:00.000Z',
  status: 'scheduled',
  meeting_link: MEET,
  meeting_mode: null,
  package: 'trial',
  ...over,
});
const wayOf = (l: FamilyLesson, academy: AcademyMeetingSwitches) =>
  familyTarget(l, {
    academy,
    inApp: true,
    classroom: true,
    back: false,
    now: new Date('2026-12-17T16:05:00.000Z'),
  }).way;

describe('familyTarget: the way into a trial lesson', () => {
  it('trial switch on, academy default off: our classroom', () => {
    expect(wayOf(lesson(), TRIAL_ON)).toBe('classroom');
  });

  it('trial switch off, academy default on: the stored link', () => {
    expect(wayOf(lesson(), TRIAL_OFF)).toBe('link');
  });

  it('a package lesson ignores the trial switch and follows meeting_link_auto', () => {
    expect(wayOf(lesson({ package: '8' }), TRIAL_ON)).toBe('link');
    expect(wayOf(lesson({ package: null }), TRIAL_ON)).toBe('link');
    expect(wayOf(lesson({ package: '8' }), TRIAL_OFF)).toBe('classroom');
  });

  it("the teacher's own mode wins over the trial switch", () => {
    expect(wayOf(lesson({ meeting_mode: 'static' }), TRIAL_ON)).toBe('link');
    expect(wayOf(lesson({ meeting_mode: 'platform' }), TRIAL_OFF)).toBe('classroom');
  });
});
