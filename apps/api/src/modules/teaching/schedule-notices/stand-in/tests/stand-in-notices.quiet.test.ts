import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import { AT, harness, NOW } from '@/modules/teaching/schedule-notices/schedule-notices.fakes';
import { row, STAND_IN, told } from '@/modules/teaching/schedule-notices/stand-in/stand-in.fakes';

describe('StandInNotices: who is not told', () => {
  it('whoever made the change', async () => {
    const { pushes } = await told({ ...STAND_IN, actorId: 'pT2' });
    expect(pushes.flatMap((p) => p.profileIds).sort()).toEqual(['pG1', 'pT1']);
  });

  it('nobody about a lesson that has started', async () => {
    const { pushes } = await told(STAND_IN, row(), AT);
    expect(pushes).toEqual([]);
  });

  it('nobody when the lesson is gone', async () => {
    const h = harness();
    h.repo.lesson.mockResolvedValue(null);
    await h.standIns.handle(STAND_IN, NOW);
    expect(h.push.notifyProfiles).not.toHaveBeenCalled();
  });

  it('a moved lesson is told as before, by the moved words alone', async () => {
    const moved: ScheduleChange = {
      kind: 'lesson_rescheduled',
      lessonId: 'L2',
      fromStartsAt: '2026-11-01T15:00:00Z',
      actorId: 'pADMIN',
    };
    const { pushes, repo } = await told(moved);
    expect(pushes.map((p) => p.wording)).toEqual([undefined, undefined]);
    expect(repo.teacher).not.toHaveBeenCalled();
  });
});

describe('the listener', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    return () => vi.useRealTimers();
  });

  it('hears the change from the lesson events', async () => {
    const h = harness();
    h.repo.lesson.mockResolvedValue(row());
    await h.events.scheduleChanged(STAND_IN);
    expect(h.push.notifyProfiles).toHaveBeenCalled();
  });

  it('a failed read never fails the change, which is already saved', async () => {
    const h = harness();
    h.repo.lesson.mockRejectedValue(new Error('down'));
    await expect(h.events.scheduleChanged(STAND_IN)).resolves.toBeUndefined();
    expect(h.push.notifyProfiles).not.toHaveBeenCalled();
  });
});
