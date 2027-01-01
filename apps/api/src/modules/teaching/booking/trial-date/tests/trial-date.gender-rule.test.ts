import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aFitNobodyChose,
  aManForAGirl,
  REFUSED,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { IDS, NOW } from '@/modules/teaching/booking/booking.fakes';
import {
  fakeTrialDates,
  trialRequest,
} from '@/modules/teaching/booking/trial-date/trial-date.fakes';

describe('a new trial date never gives a girl a man (R-OPEN)', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('refuses the check and the pick, and saves nothing', async () => {
    const t = fakeTrialDates({ fit: aManForAGirl(IDS.teacher, [IDS.s1]) });
    const target = await t.service.target(trialRequest());
    await expect(t.service.check(target)).rejects.toMatchObject(REFUSED);
    await expect(t.service.pick(target, 'actor')).rejects.toMatchObject(REFUSED);
    expect(t.trialQueries.pick).not.toHaveBeenCalled();
    expect(t.events.scheduleChanged).not.toHaveBeenCalled();
  });

  it('saves it while nobody turned the rule on', async () => {
    const t = fakeTrialDates({ fit: aManForAGirl(IDS.teacher, [IDS.s1], aFitNobodyChose) });
    const target = await t.service.target(trialRequest());
    await expect(t.service.check(target)).resolves.toBeDefined();
    await t.service.pick(target, 'actor');
    expect(t.trialQueries.pick).toHaveBeenCalledTimes(1);
  });
});
