import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { render, screen } from '@testing-library/react-native';
import { monthLabel } from '@/money/shared/months';
import { PaymentFilters } from './PaymentFilters';

// Late on 31 October on the device; the API is already in November in Riyadh.
const DEVICE = new Date('2026-10-31T12:00:00.000Z');
const SERVER = new Date('2026-11-02T12:00:00.000Z');
const props = { kind: 'all' as const, month: 'all', onKind: jest.fn(), onMonth: jest.fn() };

beforeEach(() => jest.useFakeTimers({ now: DEVICE, advanceTimers: true }));
afterEach(() => {
  learnServerTime(DEVICE.toUTCString(), deviceNowMs());
  jest.useRealTimers();
});

test('the month chips end at the academy month by the server clock', async () => {
  learnServerTime(SERVER.toUTCString(), deviceNowMs());
  await render(<PaymentFilters {...props} />);
  expect(screen.getByText(monthLabel('2026-11'))).toBeTruthy();
  expect(screen.queryByText(monthLabel('2026-05'))).toBeNull();
});

test('with no skew they end at the device month', async () => {
  await render(<PaymentFilters {...props} />);
  expect(screen.queryByText(monthLabel('2026-11'))).toBeNull();
  expect(screen.getByText(monthLabel('2026-10'))).toBeTruthy();
});
