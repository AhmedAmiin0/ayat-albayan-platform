import { pickUpToProgress } from '@ab/schedule';
import { t } from '../../../../../lib/i18n/i18n';
import { nextGate } from '../next-gate';

const ready = { count: 2, most: 2, missing: 0, busy: false, blockBusy: true, loading: false };

test('all picked and free: Next opens with nothing to say', () => {
  expect(nextGate(ready)).toEqual({ ready: true, reason: null, tone: 'act' });
});

test('what is missing is named in the order it is fixed', () => {
  expect(nextGate({ ...ready, count: 0, missing: 0 }).reason).toBe(t.booking.noDays);
  const over = nextGate({ ...ready, count: 3, missing: 1 });
  expect(over).toMatchObject({ ready: false, reason: pickUpToProgress(t.booking, 3, 2) });
  expect(nextGate({ ...ready, missing: 1, loading: true }).reason).toBe(t.booking.pickDayTimes);
  expect(nextGate({ ...ready, loading: true, busy: true }).reason).toBe(t.common.loading);
});

test('no plan: any count is fine', () => {
  expect(nextGate({ ...ready, most: null, count: 7 }).ready).toBe(true);
});

test('a busy time: sales are stopped in red, the admin goes on with a review line', () => {
  expect(nextGate({ ...ready, busy: true })).toEqual({
    ready: false,
    reason: t.courseDays.status.blocked,
    tone: 'bad',
  });
  expect(nextGate({ ...ready, busy: true, blockBusy: false })).toEqual({
    ready: true,
    reason: t.lessonTimes.unchecked,
    tone: 'act',
  });
});
