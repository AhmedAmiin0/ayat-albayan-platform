import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery, teacherPagesClient } from '@/test/query';
import { BALANCE, page, PAYMENT, SESSIONS } from '@/earnings/testing/fixtures';
import { MyEarningsScreen } from './MyEarningsScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: (p: string) => mockPush(p) } }));

beforeEach(() => {
  jest.clearAllMocks();
  const reads: [string, unknown][] = [
    ['/sessions', page(SESSIONS)],
    ['/payments', page([PAYMENT])],
  ];
  mockApi.clear();
  mockApi.onRead(({ path: p }) =>
    Promise.resolve(reads.find(([part]) => p.includes(part))?.[1] ?? BALANCE),
  );
});

test('«مستحقاتي»: the three cards and every lesson with its status, from the /teachers/me routes only', async () => {
  await renderWithQuery(<MyEarningsScreen />, teacherPagesClient());
  expect(await screen.findByText(t.earnings.outstanding)).toBeTruthy();
  expect(await screen.findByText(t.earnings.statusName.partially_paid)).toBeTruthy();
  expect(screen.getByText(t.earnings.statusName.paid)).toBeTruthy();
  expect(
    mockApi
      .reads()
      .map((r): [string] => [r.path])
      .every(([p]) => p.startsWith('/teachers/me/earnings')),
  ).toBe(true);
});

test('read only: no ticks, no pay button; the monthly statements are one tap away', async () => {
  await renderWithQuery(<MyEarningsScreen />, teacherPagesClient());
  await screen.findByText(t.earnings.statusName.partially_paid);
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  expect(screen.queryByText(t.earnings.pay)).toBeNull();
  await fireEvent.press(screen.getByText(t.earnings.monthly));
  expect(mockPush).toHaveBeenCalledWith('/teacher/more/payouts');
});

test('«الدفعات» lists what was paid to me; the unpaid filter asks the API for it', async () => {
  await renderWithQuery(<MyEarningsScreen />, teacherPagesClient());
  await fireEvent.press(await screen.findByText(t.earnings.filter.unpaid));
  await screen.findByText(t.earnings.outstanding);
  expect(
    mockApi
      .reads()
      .map((r): [string] => [r.path])
      .some(([p]) => p.includes('status=unpaid')),
  ).toBe(true);
  await fireEvent.press(screen.getByText(t.earnings.mobile.payments));
  expect(await screen.findByText(/دفعة أكتوبر/)).toBeTruthy();
});

test('«كشوف الشهر» switched off: no button to the statements', async () => {
  await renderWithQuery(<MyEarningsScreen />, teacherPagesClient(false));
  await screen.findByText(t.earnings.statusName.partially_paid);
  expect(screen.queryByText(t.earnings.monthly)).toBeNull();
});
