import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import { AT, harness, NOW } from '@/modules/teaching/schedule-notices/schedule-notices.fakes';
import {
  kept,
  row,
  STAND_IN,
  told,
} from '@/modules/teaching/schedule-notices/stand-in/stand-in.fakes';

describe('StandInNotices: who is not told', () => {
  it('whoever made the change', async () => {
    const { pushes } = await told({ ...STAND_IN, actorId: 'pT2' });
    expect(pushes.flatMap((p) => p.profileIds).sort()).toEqual(['pG1', 'pT1']);
  });

  it('nobody about a lesson that has started, not even that it stays', async () => {
    const news = [await told(STAND_IN, row(), AT), await told(kept('O1'), row(), AT)];
    expect(news.map(({ pushes }) => pushes)).toEqual([[], []]);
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

describe('StandInNotices: the change is saved already', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    return () => vi.useRealTimers();
  });

  it('a lesson that is gone tells nobody', async () => {
    const h = harness();
    h.repo.lesson.mockResolvedValue(null);
    await h.events.scheduleChanged(STAND_IN);
    expect(h.push.notifyProfiles).not.toHaveBeenCalled();
  });

  it('a failed read never fails the change', async () => {
    const h = harness();
    h.repo.lesson.mockRejectedValue(new Error('down'));
    await expect(h.events.scheduleChanged(STAND_IN)).resolves.toBeUndefined();
    expect(h.push.notifyProfiles).not.toHaveBeenCalled();
  });
});
