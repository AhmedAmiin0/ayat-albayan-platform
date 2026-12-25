import { describe, expect, it } from 'vitest';
import type { TakenLessonRow } from '@/modules/teaching/schedule-notices/notice.build';
import {
  harness,
  NOW,
  RESUMED,
  teacher,
} from '@/modules/teaching/schedule-notices/schedule-notices.fakes';

// The last day of a pause moved: the teacher of the course and the family know of the pause.
// Whoever stands in for one of the lessons it now takes or gives back does not (docs/81 §5.7).
const MOVED = { lessonIds: ['l1', 'l2'], endMovedAt: '2026-11-01T06:00:00.000Z' };
const SHORTER = { ...RESUMED, ...MOVED };
const LONGER = { ...SHORTER, kind: 'course_paused' } as const;
const BOTH = [LONGER, SHORTER];

const NINE = teacher({ id: 'T9', profile_id: 'pT9', phone_e164: '+966500000009' });
const lesson = (id: string, starts_at: string, over: Partial<TakenLessonRow> = {}) => ({
  id,
  starts_at,
  stand_in_for: null,
  teacher: teacher(),
  ...over,
});
const OWN = lesson('l1', '2026-11-03T08:00:00Z');
const STOOD_IN = lesson('l2', '2026-11-05T08:00:00Z', { stand_in_for: 'T1', teacher: NINE });

const toldOf = async (change: (typeof BOTH)[number], lessons: TakenLessonRow[]) => {
  const h = harness();
  h.repo.lessons.mockResolvedValue(lessons);
  h.repo.lessonsBack.mockResolvedValue(lessons);
  await h.notices.handle(change, NOW);
  return h;
};

describe('ScheduleNotices: the last day of a pause moved', () => {
  it.each(BOTH)('$kind: only the stand-in hears it, with their own first lesson', async (change) => {
    const h = await toldOf(change, [OWN, STOOD_IN, { ...STOOD_IN, id: 'l3' }]);
    expect(h.queued()).toEqual([`${change.kind}:P1@${MOVED.endMovedAt}:t:T9`]);
    const [target, ...more] = h.push.notifyProfiles.mock.calls.map(([one]) => one);
    expect(more).toEqual([]);
    expect(target).toMatchObject({ kind: change.kind, profileIds: ['pT9'] });
    expect(target?.vars.when).toContain('5');
  });

  it.each(BOTH)('$kind: nobody hears it where no one stands in', async (change) => {
    const h = await toldOf(change, [OWN]);
    expect(h.queued()).toEqual([]);
    expect(h.push.notifyProfiles).not.toHaveBeenCalled();
  });

  it.each(BOTH)('$kind: a lesson that has started is no news', async (change) => {
    const h = await toldOf(change, [{ ...STOOD_IN, starts_at: '2026-10-31T08:00:00Z' }]);
    expect(h.queued()).toEqual([]);
  });

  it('a lesson of a stand-in that this change did not give back is left out', async () => {
    const h = await toldOf(SHORTER, [OWN, { ...STOOD_IN, id: 'l7' }]);
    expect(h.queued()).toEqual([]);
  });

  it('moved twice: each time is news of its own', async () => {
    const h = await toldOf(SHORTER, [STOOD_IN]);
    await h.notices.handle({ ...SHORTER, endMovedAt: '2026-11-01T07:00:00.000Z' }, NOW);
    expect(h.queued()).toHaveLength(2);
    expect(new Set(h.queued()).size).toBe(2);
  });
});
