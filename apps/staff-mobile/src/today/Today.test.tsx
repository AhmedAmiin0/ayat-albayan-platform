import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { answered } from '@/today/testing/answered';
import { t, ltr } from '@ab/mobile-kit';
import { confirmingQueryClient, renderWithQuery } from '@/test/query';
import TodayRoute from '../../app/(tabs)/index';
import { cancelled, done, muscat, pending } from './testing/fixtures';
import { column, row } from './testing/labels';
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
// The sheet's chat button reads the profile routes (DetailsChat.test); here they answer [].
jest.mock('@/calendar/details/DetailsChat', () => ({ DetailsChat: () => null }));
// The greeting's first name reads /me/profile (TodayHeader.test); here it would take the day's
// mocked answers.
jest.mock('@ab/mobile-kit/lib/profile/my-profile', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/profile/my-profile'),
  useMyProfile: () => ({ data: undefined }),
}));

/** GET /lessons/day calls only (the sheet also reads each student's balance and the settings). */
const dayCalls = () =>
  mockApiFetch.mock.calls.filter(([path]: [string]) => path.startsWith('/lessons/day')).length;
beforeEach(() => {
  mockApiFetch.mockReset();
  // Thursday 1 Oct 2026, 16:20 in Riyadh: pending (16:00–16:45) runs, muscat (17:00) is ahead.
  jest.useFakeTimers({ now: new Date('2026-10-01T13:20:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('the greeting by the Riyadh clock is the header (no «اليوم» title), the date line, and today in Riyadh is what it asks for', async () => {
  mockApiFetch.mockResolvedValue([]);
  await renderWithQuery(<TodayRoute />, confirmingQueryClient());
  expect(screen.getByRole('header', { name: t.today.greeting.afternoon })).toBeTruthy(); // 16:20 Riyadh
  expect(screen.queryByText(t.today.title)).toBeNull();
  expect(screen.getByText('الخميس 1 أكتوبر · بتوقيت الرياض')).toBeTruthy();
  await waitFor(() =>
    expect(mockApiFetch).toHaveBeenCalledWith('/lessons/day?date=2026-10-01&tz=Asia%2FRiyadh'),
  );
});

test('the summary counts the shown day; a column filters the list, a second tap and «الكل» reset it', async () => {
  mockApiFetch.mockResolvedValue([done, pending, muscat, cancelled].map(answered));
  await renderWithQuery(<TodayRoute />, confirmingQueryClient());
  expect(await screen.findByRole('button', column('all', 3))).toBeTruthy();
  expect(screen.getByRole('button', column('completed', 1))).toBeTruthy();
  expect(screen.getByRole('button', row('جنى وليد'))).toBeTruthy();

  // No hero under a filter.
  await fireEvent.press(screen.getByRole('button', column('scheduled', 1)));
  expect(
    screen.getByRole('button', { ...column('scheduled', 1, true), selected: true }),
  ).toBeTruthy();
  expect(screen.getByRole('button', row('يوسف أحمد'))).toBeTruthy();
  expect(screen.queryByRole('button', row('جنى وليد'))).toBeNull();
  expect(screen.queryByText(t.today.running)).toBeNull();
  // A second tap: everything again.
  await fireEvent.press(screen.getByRole('button', column('scheduled', 1, true)));
  expect(screen.getByText(t.today.running)).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', column('completed', 1)));
  expect(screen.getByText('جودى خالد')).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'انتهت حلقة واحدة اليوم', expanded: true }),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', column('scheduled', 1)));
  await fireEvent.press(screen.getByRole('button', { name: t.today.all }));
  expect(screen.getByRole('button', { ...column('all', 3), selected: true })).toBeTruthy();
  expect(dayCalls()).toBe(1);
});

test('the hero is the lesson under way; the rest are quiet rows with no buttons of their own', async () => {
  mockApiFetch.mockResolvedValue([muscat, cancelled, pending, done].map(answered));
  await renderWithQuery(<TodayRoute />, confirmingQueryClient());
  expect(await screen.findByText(t.today.running)).toBeTruthy();
  expect(screen.getByText('16:00')).toBeTruthy();
  expect(screen.getByText(`مع أ. أبرار · ${t.enums.duration['45']}`)).toBeTruthy();
  expect(screen.getByText(`أ. أبرار · ${t.enums.duration['60']}`)).toBeTruthy();
  expect(screen.getByRole('button', row('جنى وليد'))).toBeTruthy();
  // No inline actions left on the list: confirm/cancel/move live in the sheet.
  expect(screen.queryByRole('button', { name: t.today.cancel })).toBeNull();
  expect(screen.queryByRole('button', { name: t.lessons.rescheduleSubmit })).toBeNull();
});

test('a row opens «تفاصيل الحلقة» with the student codes; ended lessons fold and unfold', async () => {
  mockApiFetch.mockResolvedValue([done, pending, muscat].map(answered));
  await renderWithQuery(<TodayRoute />, confirmingQueryClient());
  const fold = await screen.findByRole('button', { name: 'انتهت حلقة واحدة اليوم' });
  expect(screen.queryByText('جودى خالد')).toBeNull();
  await fireEvent.press(fold);
  expect(screen.getByText('جودى خالد')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', row('جنى وليد')));
  expect(await screen.findByRole('header', { name: 'جنى وليد' })).toBeTruthy();
  expect(screen.getByText(ltr('AB-0185'))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  expect(screen.queryByRole('header', { name: 'جنى وليد' })).toBeNull();
});
