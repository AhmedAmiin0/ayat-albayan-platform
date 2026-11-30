import { fireEvent, screen, within } from '@testing-library/react-native';
import { answered } from '@/today/testing/answered';
import { ApiError, t } from '@ab/mobile-kit';
import { confirmingQueryClient, renderWithQuery } from '@/test/query';
import TodayRoute from '../../app/(tabs)/index';
import { done, muscat, pending } from './testing/fixtures';
import { column } from './testing/labels';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
// The bell reads its own API (notifications/BellButton.test); here it would take the day's
// mocked answers.
jest.mock('@/notifications/BellButton', () => ({ BellButton: () => null }));
// Family requests read their own route and are tested separately.
jest.mock('@/today/requests/FamilyRequests', () => ({ FamilyRequests: () => null }));
// The greeting's first name reads /me/profile (TodayHeader.test); here it would take the day's
// mocked answers.
jest.mock('@ab/mobile-kit/lib/profile/my-profile', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/profile/my-profile'),
  useMyProfile: () => ({ data: undefined }),
}));

beforeEach(() => {
  mockApiFetch.mockReset();
  // Thursday 1 Oct 2026, 16:20 in Riyadh: pending (16:00–16:45) runs, muscat (17:00) is ahead.
  jest.useFakeTimers({ now: new Date('2026-10-01T13:20:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('a quiet day: «انتهت حلقات اليوم», tomorrow’s first lesson, and «جدول الغد»', async () => {
  jest.setSystemTime(new Date('2026-10-01T16:00:00Z'));
  const at = { starts_at: '2026-10-02T05:00:00.000Z', ends_at: '2026-10-02T05:45:00.000Z' };
  const tomorrow = [
    { ...pending, ...at, id: 'tm' },
    { ...pending, ...at, id: 'tm2' },
  ];
  mockApiFetch.mockImplementation(async (path: string) =>
    (path.includes('2026-10-02') ? tomorrow : [done, pending]).map(answered),
  );
  await renderWithQuery(<TodayRoute />, confirmingQueryClient());
  expect(await screen.findByRole('header', { name: t.today.quietTitle })).toBeTruthy();
  expect(await screen.findByText('غدًا حلقتان، أولها الساعة 08:00.')).toBeTruthy();
  expect(screen.getByRole('button', { name: t.today.tomorrowSchedule })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'انتهت حلقتان اليوم' })).toBeTruthy();
});

test('no lessons today: the Today empty state; an empty column says so', async () => {
  mockApiFetch.mockResolvedValue([done, muscat].map(answered));
  await renderWithQuery(<TodayRoute />, confirmingQueryClient());
  await fireEvent.press(await screen.findByRole('button', column('scheduled', 0)));
  expect(
    within(screen.getByTestId('screen-body')).getByRole('header', { name: t.today.emptyFilter }),
  ).toBeTruthy();

  mockApiFetch.mockResolvedValue([]);
  await renderWithQuery(<TodayRoute />, confirmingQueryClient());
  expect(await screen.findByRole('header', { name: t.today.empty })).toBeTruthy();
});

test('failed with nothing saved: error and retry', async () => {
  mockApiFetch.mockRejectedValueOnce(new ApiError(500)).mockResolvedValue([pending].map(answered));
  await renderWithQuery(<TodayRoute />, confirmingQueryClient());
  expect(await screen.findByRole('alert')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByText('يوسف أحمد')).toBeTruthy();
});
