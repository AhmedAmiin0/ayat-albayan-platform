import { DEFAULT_JOIN_WINDOW } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { at, sampleLesson } from '@/modules/messaging/reminders/reminders.fakes';
import { joinCandidates, platformLesson, sentLinks, type RoomContext } from './reminders.links';

// A trial lesson (its rule's package is 'trial') follows settings.trial_lessons_platform, every
// other lesson settings.meeting_link_auto; a teacher's own meeting_mode wins over both.
// Invented data (reminders.fakes).

const ORIGIN = 'https://app.example';
const FIXED = 'https://meet.jit.si/ab-room-7';
const DUE = { now: at('2026-10-04T13:10:00Z'), minutesBefore: 60, win: DEFAULT_JOIN_WINDOW };
const ctxOf = (meeting_link_auto: boolean, trial_lessons_platform: boolean): RoomContext => ({
  academy: { meeting_link_auto, trial_lessons_platform },
  livekit: true,
  joinOk: true,
  origin: ORIGIN,
});
const TRIAL_ON = ctxOf(false, true);
const TRIAL_OFF = ctxOf(true, false);

const teacher = (meeting_mode: string | null) => ({
  id: 't-1',
  display_name_ar: 'هدى',
  phone_e164: '+966500000201',
  tz: 'Asia/Riyadh',
  meeting_mode,
});
const lessonOf = (pkg: string | null, mode: string | null = null) =>
  sampleLesson({ rule: pkg === null ? null : { package: pkg }, teacher: teacher(mode) });

const linkOf = (lesson: ReturnType<typeof sampleLesson>, ctx: RoomContext) =>
  sentLinks([lesson], ctx)[0]?.meeting_link;
const familyLinks = (lesson: ReturnType<typeof sampleLesson>, ctx: RoomContext) =>
  joinCandidates([lesson], ctx, DUE).map((c) => c.platform);

describe('a trial lesson follows trial_lessons_platform', () => {
  it('trial switch on, meeting_link_auto off: the classroom for the teacher and each family', () => {
    const trial = lessonOf('trial');
    expect(platformLesson(trial, TRIAL_ON)).toBe(true);
    expect(linkOf(trial, TRIAL_ON)).toBe(`${ORIGIN}/classroom/lesson-1`);
    expect(familyLinks(trial, TRIAL_ON)).toEqual([true, true, true]);
  });

  it('trial switch off, meeting_link_auto on: the trial keeps its fixed link, no family link', () => {
    const trial = lessonOf('trial');
    expect(platformLesson(trial, TRIAL_OFF)).toBe(false);
    expect(linkOf(trial, TRIAL_OFF)).toBe(FIXED);
    expect(familyLinks(trial, TRIAL_OFF)).toEqual([]);
  });
});

describe('a non-trial lesson ignores the trial switch', () => {
  it.each([['monthly_8'], [null]] as const)('package %s follows meeting_link_auto', (pkg) => {
    const lesson = lessonOf(pkg);
    expect(linkOf(lesson, TRIAL_ON)).toBe(FIXED);
    expect(familyLinks(lesson, TRIAL_ON)).toEqual([]);
    expect(linkOf(lesson, TRIAL_OFF)).toBe(`${ORIGIN}/classroom/lesson-1`);
  });

  it('a lesson read without its rule (an older fake) follows meeting_link_auto', () => {
    const bare = sampleLesson({ teacher: teacher(null) });
    expect(platformLesson(bare, TRIAL_ON)).toBe(false);
    expect(platformLesson(bare, TRIAL_OFF)).toBe(true);
  });
});

describe("the teacher's own mode wins over both switches", () => {
  it("a 'static' teacher's trial keeps the fixed link with the trial switch on", () => {
    const trial = lessonOf('trial', 'static');
    expect(linkOf(trial, TRIAL_ON)).toBe(FIXED);
    expect(familyLinks(trial, TRIAL_ON)).toEqual([]);
  });

  it("a 'platform' teacher's trial is in the classroom with the trial switch off", () => {
    const trial = lessonOf('trial', 'platform');
    expect(linkOf(trial, ctxOf(false, false))).toBe(`${ORIGIN}/classroom/lesson-1`);
    expect(familyLinks(trial, ctxOf(false, false))).toEqual([true, true, true]);
  });
});

describe('one tick, lessons of both kinds: each decided on its own', () => {
  it('the trial in the classroom, the subscribed lesson on its fixed link', () => {
    const trial = { ...lessonOf('trial'), id: 'lesson-t' };
    const paid = { ...lessonOf('monthly_8'), id: 'lesson-m' };
    const sent = sentLinks([trial, paid], TRIAL_ON).map((l) => [l.id, l.meeting_link]);
    expect(sent).toEqual([
      ['lesson-t', `${ORIGIN}/classroom/lesson-t`],
      ['lesson-m', FIXED],
    ]);
  });
});
