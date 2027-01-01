import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDS, NOW } from '@/modules/teaching/booking/booking.fakes';
import {
  ACTOR,
  fakeTrialDates,
  OTHER_TEACHER,
  trialRequest,
  trialRow,
} from '@/modules/teaching/booking/trial-date/trial-date.fakes';

// The reminders leave out a family that was told of this hour for the lesson before
// (docs/83-hr.md §5.7), so its yes must come along: nobody would ask for it again.

const SAME_HOUR = '2026-10-04T14:00:00+00:00';

async function marked(on: boolean, trial: Parameters<typeof trialRow>[0]) {
  const s = fakeTrialDates({
    rows: [trialRow({ ...trial, teacher_id: OTHER_TEACHER })],
    leaveLessons: on,
  });
  const target = await s.service.target(trialRequest());
  await s.service.pick(target, ACTOR);
  return s.trialQueries.pick.mock.calls[0]?.[0].change?.lessons?.[0];
}

describe('a confirmed trial that another teacher takes at the same hour', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('stays confirmed while the leave lessons part is on', async () => {
    const lesson = await marked(true, { status: 'confirmed', starts_at: SAME_HOUR });
    expect(lesson).toMatchObject({ teacher_id: IDS.teacher, keep_confirmed: true });
  });

  it.each([
    ['the part is off', false, { status: 'confirmed', starts_at: SAME_HOUR }],
    ['the hour is another', true, { status: 'confirmed' }],
    ['nobody had confirmed', true, { status: 'scheduled', starts_at: SAME_HOUR }],
  ] as const)('is asked as today when %s', async (_why, on, trial) => {
    expect(await marked(on, trial)).not.toHaveProperty('keep_confirmed');
  });
});
