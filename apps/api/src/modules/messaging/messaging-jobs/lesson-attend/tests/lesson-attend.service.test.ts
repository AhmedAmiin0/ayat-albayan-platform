import { describe, expect, it } from 'vitest';
import { aLesson, GUARDIAN_PROFILE, TEACHER_PROFILE, timing } from './lesson-attend.builder';
import { fakeAttend, snapshotOf } from './lesson-attend.fakes';

const NOW = timing('11:50:00').now;
const after = (min: number) => new Date(NOW.getTime() + min * 60_000);

describe('LessonAttendService.runOnce', () => {
  it('switched off: the repo is not read and nothing is sent', async () => {
    const off = { lesson_attend_ring_enabled: false };
    const f = fakeAttend({ settings: off, lessons: [aLesson().build()] });
    expect(await f.service.runOnce(NOW)).toEqual({ lessons: 0, targets: 0 });
    expect(f.upcoming).not.toHaveBeenCalled();
    expect(f.notifyProfiles).not.toHaveBeenCalled();
  });

  it('notification rules unread: nothing is sent', async () => {
    const f = fakeAttend({ snapshot: null, lessons: [aLesson().build()] });
    expect(await f.service.runOnce(NOW)).toEqual({ lessons: 0, targets: 0 });
    expect(f.notifyProfiles).not.toHaveBeenCalled();
  });

  it('on: one notifyProfiles per target of the plan', async () => {
    const f = fakeAttend({ lessons: [aLesson().build(), aLesson({ id: 'l-2' }).teacherConfirmed().build()] });
    expect(await f.service.runOnce(NOW)).toEqual({ lessons: 2, targets: 3 });
    const subjects = f.notifyProfiles.mock.calls.map(([t]) => t.subject);
    expect(subjects).toEqual(['lesson:l-1:1', 'lesson:l-1:1', 'lesson:l-2:1']);
  });

  it('a family asked about the lesson this one took the place of is not asked again', async () => {
    const before: [string, string[]][] = [['l-1', ['l-0']]];
    const key = `lesson_attend_ring:lesson:l-0:1:${GUARDIAN_PROFILE}`;
    const rungFor = async (told: string[]) => {
      const f = fakeAttend({ lessons: [aLesson().build()], before, told });
      await f.service.runOnce(NOW);
      expect(f.sameHour.before).toHaveBeenCalledWith(['l-1']);
      expect(f.told).toHaveBeenCalledWith([key]);
      return f.notifyProfiles.mock.calls.flatMap(([t]) => t.profileIds);
    };
    expect(await rungFor([key])).toEqual([TEACHER_PROFILE]);
    expect(await rungFor([])).toEqual([TEACHER_PROFILE, GUARDIAN_PROFILE]);
  });

  it('reads up to the longer of the reminder lead and the first ring', async () => {
    const f = fakeAttend({ snapshot: snapshotOf({ reminder_minutes_before: 45 }) });
    await f.service.runOnce(NOW);
    expect(f.upcoming).toHaveBeenCalledWith({ now: NOW, until: after(45) });
    const short = fakeAttend({ snapshot: snapshotOf({ reminder_minutes_before: 5 }) });
    await short.service.runOnce(NOW);
    expect(short.upcoming).toHaveBeenCalledWith({ now: NOW, until: after(10) });
  });

  it('the reminder lead decides the ask: at 45, a lesson an hour away is not asked yet', async () => {
    const snapshot = snapshotOf({ reminder_minutes_before: 45 });
    const f = fakeAttend({ snapshot, lessons: [aLesson().build()] });
    expect(await f.service.runOnce(timing('11:00:00').now)).toEqual({ lessons: 1, targets: 0 });
  });
});
