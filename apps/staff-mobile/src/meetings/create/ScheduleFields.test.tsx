import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { render, screen } from '@testing-library/react-native';
import { dayChipLabel } from '@/meetings/invite/invite-text';
import { ScheduleFields } from './ScheduleFields';

const DEVICE = new Date('2026-10-03T12:00:00.000Z');
const SERVER = new Date('2026-10-05T12:00:00.000Z');
const TZ = 'Asia/Riyadh';
const slot = { date: '2026-10-05', hour: 17, minute: 0, durationMin: 60 };

beforeEach(() => jest.useFakeTimers({ now: DEVICE, advanceTimers: true }));
afterEach(() => {
  learnServerTime(DEVICE.toUTCString(), deviceNowMs());
  jest.useRealTimers();
});

test('the 14 day chips run from the server day, not the device day', async () => {
  learnServerTime(SERVER.toUTCString(), deviceNowMs());
  await render(<ScheduleFields slot={slot} onChange={jest.fn()} tz={TZ} />);
  expect(screen.getByText(dayChipLabel('2026-10-18', false))).toBeTruthy();
  expect(screen.queryByText(dayChipLabel('2026-10-04', false))).toBeNull();
});

test('with no skew they run from the device day', async () => {
  await render(<ScheduleFields slot={slot} onChange={jest.fn()} tz={TZ} />);
  expect(screen.getByText(dayChipLabel('2026-10-04', false))).toBeTruthy();
});
